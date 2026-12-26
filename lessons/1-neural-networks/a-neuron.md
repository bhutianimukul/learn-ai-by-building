---
id: 1-neural-networks/a-neuron
title: A neuron
build: One neuron in plain Python. It multiplies, adds and squashes. You train it to act as AND and as OR by nudging its three numbers, and then you meet the rule it can never learn.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "weights", "training-vs-inference", "slope-by-nudging"]
widget: a-neuron
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 6 | https://www.deeplearningbook.org/contents/mlp.html | 2016
  - Karpathy, micrograd, nn.py | https://github.com/karpathy/micrograd/blob/master/micrograd/nn.py | opened 2026-12-26
  - Geva et al., Transformer Feed-Forward Layers Are Key-Value Memories | https://arxiv.org/abs/2012.14913 | 2020-12-29
  - Hugging Face, SmolLM2-135M, config.json | https://huggingface.co/HuggingFaceTB/SmolLM2-135M/blob/main/config.json | opened 2026-12-26
  - Hugging Face transformers, modeling_llama.py | https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

You have written this alert rule: page someone if errors are high *and* latency is high. You chose the rule. A [[neuron]] is a rule of the same kind, with the choosing left out: it has a few numbers inside, and training finds them from examples.

A language model holds tens of thousands of these small rules, or many more. Here you build one, watch it learn two rules, and find a third rule that no setting of it can express.

### What runs on this page

- **Everything is computed in your browser**, by your code and by a short supplied file in plain Python. No language model runs.
- **The data is four cases.** They are all the pairs you can make from two on/off inputs, so you can check every result by hand.

## Predict

A neuron has two inputs. Each input has a weight, the number it is multiplied by. Here both weights are 1. Then the neuron adds one more number, −1.5, and says "yes" if the total is above zero.

<predict-q id="p-score" kind="number" answer="0.5" accept="0.5|.5|1/2" tolerance="0.001">

Both inputs are on, so both are 1. What is the total?

<div slot="reveal">

**0.5.** That is `1×1 + 1×1 − 1.5`. It is above zero, so the neuron says yes.

Now switch one input off: `1×1 + 0×1 − 1.5 = −0.5`. No. With both off it is −1.5. No again. The neuron says yes only when both inputs are on. Three numbers, and you have the rule AND.

</div>
</predict-q>

## Play

Three numbers and four cases. The square shows the cases as dots, and the grey side is where the neuron says 1. Try this:

1. The rule is **AND**, and the neuron gets 2 of 4 right. Fix it by moving only **b**.
2. Press **Reset**, then **Train 100 steps**. Which way did the three numbers move?
3. Choose **XOR**: exactly one input on. Look for a setting that gets all four right. Give up after a minute.

<neuron-bench id="bench"></neuron-bench>

The player follows one case through your neuron, and then shows one training step.

<flow-player flow="neuron-pass" input-from="#bench" title="One case through the neuron, then one step of training"></flow-player>

## The idea

### Multiply, add, squash

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Two inputs, each multiplied by its own weight, are added together with a bias. The total goes through a squashing curve and comes out between 0 and 1.">
  <text x="10" y="40" font-size="20">x₁</text>
  <text x="10" y="100" font-size="20">x₂</text>
  <text x="10" y="160" font-size="20">b</text>
  <path class="ink" d="M36 36 L122 82"/>
  <path class="ink" d="M36 95 L120 95"/>
  <path class="ink" d="M30 153 L122 108"/>
  <text x="66" y="42" font-size="17" class="soft">× w₁</text>
  <text x="54" y="88" font-size="17" class="soft">× w₂</text>
  <path class="ink" d="M150 72 Q174 74 174 96 Q172 120 148 119 Q125 117 125 95 Q127 72 151 72"/>
  <text x="138" y="103" font-size="22">+</text>
  <path class="ink hl" d="M178 96 L206 96 M197 89 L208 96 L197 103"/>
  <path class="ink" d="M214 118 Q240 118 246 96 Q252 74 280 74"/>
  <text x="222" y="146" font-size="16" class="soft">0 to 1</text>
  <text x="10" y="206" font-size="18">a vote, a threshold,</text>
  <text x="10" y="232" font-size="18">and how sure</text>
</svg>
</figure>

A neuron does three small things.

1. **Multiply** each input by its [[weight|weights]]. The weight says how much that input counts, and in which direction. A negative weight is a vote against.
2. **Add** the products, plus one number of the neuron's own, the [[bias]]. The bias sets how hard it is to say yes. At −1.5, two votes of 1 are enough and one is not.
3. **Squash** the total with an [[activation function|activation-function]]. Ours is the [[sigmoid]]. It turns any number into one between 0 and 1.

<catch-up id="dot-product">

In this lesson: the multiply-and-add is the dot product of the inputs and the weights. For inputs `[1, 0]` and weights `[1, 1]` it is 1.

</catch-up>

```python
total  = x[0]*w[0] + x[1]*w[1] + b      # we call this the score
output = 1 / (1 + math.exp(-total))     # sigmoid
```

`math.exp(t)` is the number 2.718… raised to the power `t`. All you need is what the whole line does:

| score | −5 | −0.5 | 0 | 0.5 | 5 |
|---|---|---|---|---|---|
| sigmoid | 0.007 | 0.38 | 0.5 | 0.62 | 0.993 |

A score of zero gives exactly 0.5. So "above zero" and "output above 0.5" are the same question. The output adds how sure the neuron is, and it moves smoothly when a weight moves. Training needs that.

In a paper the two lines are one: $y = \sigma(w \cdot x + b)$. The dot is the dot product and $\sigma$ ("sigma") is the sigmoid.

### The bias moves a line

The places where the score is zero form a straight line across the square you played with. The weights turn the line, and the bias slides it. Everything on one side is "yes".

<figure class="hand-note">
<svg viewBox="0 0 460 180" role="img" aria-label="AND: one line cuts off the top right corner. OR: one line cuts off the bottom left corner. XOR: the two yes corners are opposite each other, and no single line separates them.">
  <text x="40" y="26" font-size="20">AND</text><text x="196" y="26" font-size="20">OR</text><text x="348" y="26" font-size="20">XOR</text>
  <g class="ink"><circle cx="30" cy="130" r="7"/><circle cx="100" cy="130" r="7"/><circle cx="30" cy="60" r="7"/></g>
  <circle cx="100" cy="60" r="7" style="fill:var(--ink)"/>
  <path class="ink hl" d="M52 44 L118 108"/>
  <g class="ink"><circle cx="180" cy="130" r="7"/></g>
  <g style="fill:var(--ink)"><circle cx="250" cy="130" r="7"/><circle cx="180" cy="60" r="7"/><circle cx="250" cy="60" r="7"/></g>
  <path class="ink hl" d="M164 80 L230 146"/>
  <g class="ink"><circle cx="335" cy="130" r="7"/><circle cx="405" cy="60" r="7"/></g>
  <g style="fill:var(--ink)"><circle cx="405" cy="130" r="7"/><circle cx="335" cy="60" r="7"/></g>
  <path class="ink no" d="M320 82 L388 148"/>
  <text x="426" y="102" font-size="24">?</text>
  <text x="30" y="170" font-size="16" class="soft">filled = the rule wants yes. one neuron = one straight line.</text>
</svg>
</figure>

<predict-q id="p-or" kind="number" answer="2">

Keep both weights at 1 and change the bias from −1.5 to −0.5. For how many of the four cases does the answer change?

<div slot="reveal">

**2.** The cases with one input on had the score −0.5 and now have 0.5. Both off stays below zero, at −0.5. Both on stays above. The neuron now says yes when at least one input is on: that is OR. The weights are the same, only the threshold moved.

</div>
</predict-q>

### Who picks the numbers?

You could, for two inputs. Nobody can for thousands. So we do what you would do with a config value you do not understand: move it a little, look at a metric, keep the direction that helped.

The metric is the [[loss]]: one number that says how wrong the neuron is. Ours is the average squared miss. How much the loss moves when you nudge a number is that number's [[slope]]. [Derivatives by nudging](#/l/1-neural-networks/derivatives-by-nudging) covers it in full.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="The training rule: new number equals old number minus rate times slope. The minus is circled: go against the slope, because the slope points uphill.">
  <text x="14" y="46" font-size="24">new = old</text>
  <text x="134" y="46" font-size="28">−</text>
  <text x="160" y="46" font-size="24">rate × slope</text>
  <path class="ink hl" d="M142 20 Q160 20 160 38 Q158 56 142 55 Q127 53 127 37 Q129 20 144 20"/>
  <path class="ink" d="M144 60 L152 84"/>
  <text x="70" y="108" font-size="18" class="soft">the slope points uphill, and we want less loss</text>
</svg>
</figure>

## Code along

Three steps. Replace each `____` and press **Run**. Already loaded: `CASES`, the four input pairs, and `GATES`, which maps a rule's name to its four wanted answers.

### Step 1: the neuron

<py-cell id="s1-neuron" title="Step 1 · multiply, add, squash" uses="one_neuron">
<script type="text/x-python" data-part="starter">
import math

def score(x, w, b):
    total = ____                       # start from the neuron's own number
    for xi, wi in zip(x, w):           # each input with its own weight
        total += ____
    return total

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

def neuron(x, w, b):
    return ____                        # squash the score

for x, wanted in zip(CASES, GATES["AND"]):
    print(x, "wanted", wanted, " score", score(x, [1, 1], -1.5), " output", round(neuron(x, [1, 1], -1.5), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def score(x, w, b):
    total = b                          # start from the neuron's own number
    for xi, wi in zip(x, w):           # each input with its own weight
        total += xi * wi
    return total

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

def neuron(x, w, b):
    return sigmoid(score(x, w, b))     # squash the score

for x, wanted in zip(CASES, GATES["AND"]):
    print(x, "wanted", wanted, " score", score(x, [1, 1], -1.5), " output", round(neuron(x, [1, 1], -1.5), 3))
</script>
<script type="text/x-python" data-part="check">
_s = score((1, 1), [2, 3], -1)
assert _s != 5, "The bias is missing. Start total at b, then add the products."
assert _s == 4, f"For inputs 1 and 1, weights 2 and 3 and bias -1 the score is 2 + 3 - 1 = 4. Yours is {_s}."
assert score((0, 1), [2, 3], 0) == 3, f"An input of 0 must add nothing: 0*2 + 1*3 = 3. Yours is {score((0, 1), [2, 3], 0)}. Multiply xi by wi."
_n = neuron((1, 1), [1, 1], -1.5)
assert abs(_n - 0.5) > 1e-9, "neuron returns the score itself. Put it through sigmoid."
assert abs(_n - 0.6225) < 0.001, f"neuron((1, 1), [1, 1], -1.5) should be sigmoid(0.5), about 0.622. Yours is {_n}."
</script>
<div data-hint>The bias is <code>b</code>. Starting the total there is the same as adding it at the end.</div>
<div data-hint><code>total += xi * wi</code>, and <code>return sigmoid(score(x, w, b))</code>.</div>
</py-cell>

These are the numbers from Predict. All four answers fall on the right side of 0.5, but the neuron is unsure: 0.62 for the case that should be 1, and 0.38 for two cases that should be 0.

### Step 2: how wrong is it?

<py-cell id="s2-loss" title="Step 2 · the average squared miss" uses="one_neuron">
<script type="text/x-python" data-part="starter">
def loss(w, b, targets):
    total = 0
    for x, wanted in zip(CASES, targets):
        miss = neuron(x, w, b) - wanted
        total += ____                  # a miss of -0.4 is as bad as a miss of 0.4
    return ____                        # the average over the cases

print("knows nothing ", round(loss([0, 0], 0, GATES["AND"]), 3))
print("chosen by hand", round(loss([1, 1], -1.5, GATES["AND"]), 3))
print("ten times that", round(loss([10, 10], -15, GATES["AND"]), 3))
</script>
<script type="text/x-python" data-part="solution">
def loss(w, b, targets):
    total = 0
    for x, wanted in zip(CASES, targets):
        miss = neuron(x, w, b) - wanted
        total += miss ** 2             # a miss of -0.4 is as bad as a miss of 0.4
    return total / len(CASES)          # the average over the cases

print("knows nothing ", round(loss([0, 0], 0, GATES["AND"]), 3))
print("chosen by hand", round(loss([1, 1], -1.5, GATES["AND"]), 3))
print("ten times that", round(loss([10, 10], -15, GATES["AND"]), 3))
</script>
<script type="text/x-python" data-part="check">
_l = loss([0, 0], 0, GATES["AND"])
assert abs(_l - 1.0) > 1e-9, "That is the sum of the four squared misses. Divide by the number of cases, len(CASES)."
assert abs(_l - 0.5) > 1e-9, "That looks like the size of the miss and not its square. Use miss ** 2."
assert _l > 0, "Misses above and below zero cancel each other. Square each miss before you add it."
assert abs(_l - 0.25) < 1e-9, f"With all numbers at 0 the output is always 0.5, so every squared miss is 0.25 and so is the average. Yours is {_l}."
assert abs(loss([1, 1], -1.5, GATES["AND"]) - 0.1152) < 0.001, "The loss of the hand-made AND should be about 0.115. Did you square each miss? Without the square, misses above and below zero cancel."
</script>
<div data-hint>Squaring removes the sign: <code>miss ** 2</code>.</div>
<div data-hint>The average is <code>total / len(CASES)</code>.</div>
</py-cell>

A neuron with all its numbers at 0 always answers 0.5, and its loss is 0.25. Keep that number in mind. The last line prints 0.0, a loss below 0.0005: weights ten times larger draw the same line, with far more certainty.

### Step 3: let it find the numbers

For each of the three numbers, nudge it up and down by 0.0001 and see how the loss moves. Then step against the slope. One round is one training step.

<py-cell id="s3-train" title="Step 3 · nudge, then step" uses="one_neuron">
<script type="text/x-python" data-part="starter">
def train(targets, steps=1000, rate=2.0, nudge=1e-4):
    numbers = [0.0, 0.0, 0.0]                       # w1, w2 and b. It knows nothing yet
    for _ in range(steps):
        slopes = []
        for i in range(3):
            up, down = numbers.copy(), numbers.copy()
            up[i] += nudge
            down[i] -= nudge
            change = loss(up[:2], up[2], targets) - loss(down[:2], down[2], targets)
            slopes.append(change / ____)            # how far apart are up and down?
        numbers = [n ____ rate * s for n, s in zip(numbers, slopes)]     # + or - ?
    return numbers

for gate in ["AND", "OR"]:
    w1, w2, b = train(GATES[gate])
    print(gate, " w1", round(w1, 2), " w2", round(w2, 2), " b", round(b, 2), " loss", round(loss([w1, w2], b, GATES[gate]), 4))
    print("    outputs", [round(neuron(x, [w1, w2], b), 2) for x in CASES], " wanted", GATES[gate])
</script>
<script type="text/x-python" data-part="solution">
def train(targets, steps=1000, rate=2.0, nudge=1e-4):
    numbers = [0.0, 0.0, 0.0]                       # w1, w2 and b. It knows nothing yet
    for _ in range(steps):
        slopes = []
        for i in range(3):
            up, down = numbers.copy(), numbers.copy()
            up[i] += nudge
            down[i] -= nudge
            change = loss(up[:2], up[2], targets) - loss(down[:2], down[2], targets)
            slopes.append(change / (2 * nudge))     # how far apart are up and down?
        numbers = [n - rate * s for n, s in zip(numbers, slopes)]        # + or - ?
    return numbers

for gate in ["AND", "OR"]:
    w1, w2, b = train(GATES[gate])
    print(gate, " w1", round(w1, 2), " w2", round(w2, 2), " b", round(b, 2), " loss", round(loss([w1, w2], b, GATES[gate]), 4))
    print("    outputs", [round(neuron(x, [w1, w2], b), 2) for x in CASES], " wanted", GATES[gate])
</script>
<script type="text/x-python" data-part="check">
_one = train(GATES["AND"], steps=1)
assert _one[2] < 0, f"After one step on AND the bias is {_one[2]:.2f}. It should go down, because three of the four answers must be 0. Step against the slope: n - rate * s."
assert abs(_one[2] + 0.5) > 1e-3, "Your slope is twice too large. up and down are two nudges apart, so divide by 2 * nudge."
assert abs(_one[2] + 0.25) < 1e-3, f"After one step on AND the bias should be 0 - 2 * 0.125 = -0.25. Yours is {_one[2]:.4f}."
for _g in ("AND", "OR"):
    _w1, _w2, _b = train(GATES[_g])
    assert right([_w1, _w2], _b, GATES[_g]) == 4, f"After 1,000 steps the neuron should get all four {_g} cases right."
</script>
<div data-hint><code>up</code> is one nudge above and <code>down</code> is one nudge below. The distance between them is <code>2 * nudge</code>.</div>
<div data-hint>A positive slope means that more of this number gives more loss. So go the other way: <code>n - rate * s</code>.</div>
</py-cell>

Nobody typed AND or OR into the neuron. The same code with other wanted answers found other numbers: about 5.48, 5.48 and −8.31 for AND, and 6.18, 6.18 and −2.84 for OR. After 1,000 steps the outputs for AND are 0.0, 0.06, 0.06 and 0.93. The line for OR sits lower, as in the drawing.

The step size is called the [[learning rate|learning-rate]]. Choosing it is a subject of its own: see [gradient descent](#/l/1-neural-networks/gradient-descent).

## Break it

<break-it id="b1">

**Experiment 1: take the bias away.** Hold `b` at 0 and train only the two weights on OR.

<predict-q id="b1-p" kind="number" answer="0.5" tolerance="0.001">

After 1,000 steps, what does this neuron answer when both inputs are 0?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no bias" uses="one_neuron">
<script type="text/x-python" data-part="starter">
def train_without_bias(targets, steps=1000, rate=2.0):
    w = [0.0, 0.0]
    for _ in range(steps):
        dw, db = slopes(w, 0.0, targets)            # db is ignored: the bias stays at 0
        w = [wi - rate * d for wi, d in zip(w, dw)]
    return w

for gate in ["OR", "AND"]:
    w = train_without_bias(GATES[gate])
    print(gate, "weights", [round(v, 2) + 0.0 for v in w], " outputs", [round(neuron(x, w, 0.0), 2) for x in CASES], " wanted", GATES[gate])
</script>
</py-cell>

<div slot="why">

It answers **0.5**, whatever the weights are: `0×w1 + 0×w2 = 0`, and the sigmoid of 0 is 0.5. On the square, the line is nailed to the corner (0, 0) and can only turn around it.

For OR the other three cases still come out well. AND is worse: every weight ends at 0 and every answer is 0.5. When all inputs are zero, the bias is the only thing left that can decide.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: ask it for XOR.** Yes when exactly one input is on. Train it, and then stop trusting the training: try 2,197 settings of the three numbers, every combination from −3 to 3 in steps of 0.5.

<predict-q id="b2-p" kind="number" answer="3">

Of the four XOR cases, how many does the best of those settings get right?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · XOR" uses="one_neuron">
<script type="text/x-python" data-part="starter">
w, b = train(GATES["XOR"], w=(1.0, -1.0), b=0.5, steps=1000)
print("trained: outputs", [round(neuron(x, w, b), 2) for x in CASES], " wanted", GATES["XOR"], " loss", round(loss(w, b, GATES["XOR"]), 3))

for gate in ["AND", "OR", "XOR"]:
    best, tried = best_on_grid(GATES[gate])
    print(f"{gate}: the best of {tried} settings gets {best} of 4 right")
</script>
</py-cell>

<div slot="why">

The best is **3 of 4**. Training does something that looks even worse: it ends at 0.5 for every case, with the loss at 0.25. That is the loss of a neuron that knows nothing. More steps will not help. For this neuron, "always 0.5" is where the slopes lead.

The two "yes" cases sit at opposite corners of the square, and so do the two "no" cases. One straight line cannot put both yes corners on one side. The training was fine. The model cannot express the rule. In your own work, tell these two apart first: *did not learn it* and *cannot say it*.

</div>
</break-it>

The way out is more than one neuron. Two neurons can each draw a line, and a third can combine their answers. That is the next lesson, [a multi-layer perceptron](#/l/1-neural-networks/an-mlp).

## In real models

Every layer of a transformer, the design behind today's language models, has two parts. Attention lets the tokens look at each other. The **feed-forward part** then works on each token alone. It holds the *hidden neurons*, called hidden because their answers stay inside the model. Each is what you just built: a dot product, then an activation.

| | yours | nanoGPT, a small GPT-2 style model | SmolLM2-135M |
|---|---|---|---|
| inputs per neuron | 2 | 768 | 576 |
| bias | yes | yes, by default | no |
| activation | sigmoid | GELU | SiLU |
| hidden neurons per layer | none, one neuron is all | 3,072 | 1,536 |
| layers | | 12 | 30 |
| hidden neurons in all | 1 | 36,864 | 46,080 |

<claim-tag kind="documented"></claim-tag> The sizes come from the two models' public code and configuration files; the last row is our multiplication. Three differences matter:

- **The inputs are not on/off values.** A neuron here reads the list of numbers that stands for one token at that point in the model. Its weights are a direction, and its score says how well the token matches that direction, as in [vectors and dot products](#/l/1-neural-networks/vectors-and-dot-products).
- **GELU and SiLU** are smooth cousins of [[ReLU|relu]], which is the simplest: it keeps a positive score and turns a negative one into 0. A hidden neuron has no reason to stay below 1.
- **SmolLM2 uses two dot products per hidden neuron.** One goes through the activation, and the result is multiplied by the other. [The feed-forward block](#/l/3-transformer/the-mlp-block) builds that form.

### What does one of them look for?

A 2020 paper asked this about a 16-layer language model with 4,096 hidden neurons per layer. The authors took 160 of its neurons at random. For each they collected the training texts that made it answer most strongly, and graduate students wrote down what the texts had in common. They found at least one pattern for every neuron, 3.6 on average. The paper's examples: texts that end with the word "substitutes"; texts that end with a time range; texts about TV shows. <claim-tag kind="documented"></claim-tag>

The paper calls the weights of such a neuron a *key*, and says keys "act as pattern detectors". Your AND neuron is one too. Its pattern is "both on".

Do not take it too far. 3.6 patterns per neuron also means that a neuron seldom stands for one clean idea. And the paper studied one model from 2019.

## Go deeper

### Why no neuron can do XOR

The grid search tried 2,197 settings. This argument covers all of them. XOR asks for four things at once:

| case | the rule wants | so the score must satisfy |
|---|---|---|
| 0, 0 | no | $b \le 0$ |
| 0, 1 | yes | $w_2 + b > 0$ |
| 1, 0 | yes | $w_1 + b > 0$ |
| 1, 1 | no | $w_1 + w_2 + b \le 0$ |

Add the two middle lines: $w_1 + w_2 + 2b > 0$. Take one $b$ to the other side: $w_1 + w_2 + b > -b$. By the first line $-b$ is zero or more, so $w_1 + w_2 + b$ is above zero. The last line says it is not. The four wishes contradict each other, so no numbers exist.

A set of cases that one straight line can split is called [[linearly separable|linearly-separable]]. There are 16 possible yes/no rules for two on/off inputs, and a search with the grid from Experiment 2 finds a neuron for 14. The two it misses are XOR and its opposite, "both the same", which fails by the same argument.

This had consequences. The Deep Learning textbook says that early models of this family were linear, and that critics, Marvin Minsky among them, pointed at the inability to learn XOR, "which led to a backlash against the entire neural network approach". <claim-tag kind="documented"></claim-tag>

### Give it a better input

One neuron fails on `x1` and `x2`. What if someone hands it a third input that helps? This is feature engineering: you compute a useful column by hand.

<py-cell id="d1-feature" title="Harder 1 · one more input" uses="one_neuron">
<script type="text/x-python" data-part="starter">
def features(x1, x2):
    return (x1, x2, ____)              # a third input that is 1 only when both are on

cases3 = [features(x1, x2) for x1, x2 in CASES]
w, b = train(GATES["XOR"], w=(0.0, 0.0, 0.0), cases=cases3, steps=1000)
print("weights", [round(v, 2) for v in w], " bias", round(b, 2))
print("outputs", [round(neuron(x, w, b), 2) for x in cases3], " wanted", GATES["XOR"])
</script>
<script type="text/x-python" data-part="solution">
def features(x1, x2):
    return (x1, x2, x1 * x2)           # a third input that is 1 only when both are on

cases3 = [features(x1, x2) for x1, x2 in CASES]
w, b = train(GATES["XOR"], w=(0.0, 0.0, 0.0), cases=cases3, steps=1000)
print("weights", [round(v, 2) for v in w], " bias", round(b, 2))
print("outputs", [round(neuron(x, w, b), 2) for x in cases3], " wanted", GATES["XOR"])
</script>
<script type="text/x-python" data-part="check">
_f = [features(*c)[2] for c in CASES]
assert _f != [0, 1, 1, 0], "That third input is the answer itself. It works, but the neuron learns nothing. Use the input that is 1 only for (1, 1)."
assert _f != [0, 1, 1, 2] and _f != [0, 1, 1, 1], f"Your third input is {_f} for the four cases. A sum or an OR does not single out (1, 1). Which operation gives 1 only when both are 1?"
assert _f == [0, 0, 0, 1], f"The third input should be 0, 0, 0, 1 for the four cases. Yours is {_f}."
assert right(w, b, GATES["XOR"], cases3) == 4, "With that input the neuron should get all four right."
</script>
<div data-hint>For 0 and 1, one arithmetic operation is the same as AND.</div>
<div data-hint><code>x1 * x2</code></div>
</py-cell>

It works, with outputs 0.08, 0.94, 0.94 and 0.05. The learned weights read like a sentence: about +5.2 for each input, and −10.86 for "both". One input is a yes, and both together cancel it.

The third input is an AND, and an AND is something a neuron can compute. So a first neuron can make the column, and a second can use it. Hidden neurons in a network are features that training made instead of you.

### The slope without nudging

Nudging costs two full losses for every number. For three numbers that is fine. A model with a hundred million numbers would need two hundred million passes over its data for one step. There is a direct way.

Follow one nudge of $w_1$ through the neuron. It passes three stations, and each multiplies the change by a factor:

1. The score changes by the input: $x_1$ per unit of weight. For the bias it is 1.
2. The output changes by the slope of the sigmoid, which is $o(1-o)$, where $o$ is the output. At $o = 0.5$ it is 0.25, its largest value.
3. The squared miss changes by $2(o - t)$, where $t$ is the wanted answer.

Multiply the three, and average over the cases. Multiplying the factors along the path is the chain rule.

<py-cell id="d2-chain" title="Harder 2 · slopes in one pass" uses="one_neuron">
<script type="text/x-python" data-part="starter">
def fast_slopes(w, b, targets):
    dw, db = [0.0, 0.0], 0.0
    for x, t in zip(CASES, targets):
        o = neuron(x, w, b)
        blame = 2 * (o - t) * ____                  # stations 3 and 2: how the loss moves with the score
        for i in range(2):
            dw[i] += blame * ____ / len(CASES)      # station 1: how the score moves with this weight
        db += blame / len(CASES)
    return dw, db

w, b = [1.0, -2.0], 0.5
print("one pass", [round(v, 6) for v in fast_slopes(w, b, GATES["OR"])[0]], round(fast_slopes(w, b, GATES["OR"])[1], 6))
print("nudging ", [round(v, 6) for v in slopes(w, b, GATES["OR"])[0]], round(slopes(w, b, GATES["OR"])[1], 6))
</script>
<script type="text/x-python" data-part="solution">
def fast_slopes(w, b, targets):
    dw, db = [0.0, 0.0], 0.0
    for x, t in zip(CASES, targets):
        o = neuron(x, w, b)
        blame = 2 * (o - t) * o * (1 - o)           # stations 3 and 2: how the loss moves with the score
        for i in range(2):
            dw[i] += blame * x[i] / len(CASES)      # station 1: how the score moves with this weight
        db += blame / len(CASES)
    return dw, db

w, b = [1.0, -2.0], 0.5
print("one pass", [round(v, 6) for v in fast_slopes(w, b, GATES["OR"])[0]], round(fast_slopes(w, b, GATES["OR"])[1], 6))
print("nudging ", [round(v, 6) for v in slopes(w, b, GATES["OR"])[0]], round(slopes(w, b, GATES["OR"])[1], 6))
</script>
<script type="text/x-python" data-part="check">
for _w, _b, _g in (([1.0, -2.0], 0.5, "OR"), ([0.3, 0.8], -1.0, "AND"), ([-1.5, 2.0], 0.2, "XOR")):
    (_a, _ab), (_n, _nb) = fast_slopes(_w, _b, GATES[_g]), slopes(_w, _b, GATES[_g])
    assert abs(_ab - _nb) < 1e-5, f"The slope of the bias should be {_nb:.5f} and yours is {_ab:.5f}. The slope of the sigmoid is o * (1 - o)."
    assert max(abs(p - q) for p, q in zip(_a, _n)) < 1e-5, f"The bias is right, but the weights' slopes should be {_n} and yours are {_a}. A weight moves the score by its input, x[i]."
</script>
<div data-hint>The sigmoid's slope can be written with its own output: <code>o * (1 - o)</code>.</div>
<div data-hint>If input <code>i</code> is 0, its weight had no part in the score, so its slope is 0. The factor is <code>x[i]</code>.</div>
</py-cell>

The two rows agree. Comparing a fast slope with a nudged one is called a gradient check, and it is the unit test for this kind of code. [Backpropagation](#/l/1-neural-networks/backprop-build-micrograd-2) does the same for any formula, without you deriving it.

### Certain, wrong and stuck

Look at the factor $o(1-o)$ again. For a score of 0 it is 0.25. For a score of 10 it is 0.000045. A neuron that is very sure of itself hardly reacts, even when it is wrong.

Start the OR neuron at a bias of −12, so that it says no to everything with full confidence. After 1,000 steps the bias has moved to −11.98. The loss is still 0.75, and 1 case of 4 is right. From a start at 0, the same 1,000 steps solved OR. Such a neuron is called *saturated*.

This has two fixes. A loss that does not fade when the output is confidently wrong is one: see [loss](#/l/1-neural-networks/loss-functions). The other is an activation that does not go flat on the positive side.

| score | −2 | 0 | 2 | where it is flat |
|---|---|---|---|---|
| sigmoid | 0.12 | 0.5 | 0.88 | at both ends |
| tanh, the sigmoid's shape from −1 to 1 | −0.96 | 0 | 0.96 | at both ends |
| ReLU, `max(0, score)` | 0 | 0 | 2 | everywhere below 0 |
| SiLU, `score * sigmoid(score)` | −0.24 | 0 | 1.76 | nearly, far below 0 |

ReLU has its own trap. A neuron whose score is below zero for every example has a slope of zero everywhere, and stays as it is. It is called a dead neuron.

A step function, exactly 0 or 1, would be the natural choice for a yes/no rule. Its slope is zero almost everywhere, so nudging tells you nothing. That is why the squash is smooth.

### Where the alert-rule comparison stops

- **You can read an alert rule.** Two weights you can also read. With 576 you cannot, and the inputs have no names.
- **A rule is written for a reason.** A neuron's numbers are only the place where the slopes led. If the examples hold an accident, it learns the accident.
- **An alert is judged alone.** A neuron in a network is trained with all the others, and may only make sense together with them.

And the brain? The textbook says these networks are "loosely inspired by neuroscience" and that it is best to think of them as "function approximation machines". <claim-tag kind="documented"></claim-tag>

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The loss goes up on every step | The step goes with the slope and not against it | With a small rate, the loss must be lower after one step |
| The answer for all-zero input never moves | No bias, or the bias is left out of the update | Print the bias before and after one step |
| The loss sits at 0.25, all outputs at 0.5 | The model cannot express the rule, or the inputs carry no signal | Try the smallest case you know it can do, such as AND |
| The loss is high and does not move | Saturation: scores far from zero | Print the scores and not only the outputs |
| One weight dominates | Inputs on different scales, such as 0 to 1 beside 0 to 10,000 | Print each input's range, and rescale |

### In production

One neuron with a sigmoid is a model you can ship. Under the name *logistic regression*, usually trained with another loss than ours, it answers yes/no questions on tables of numbers: see [logistic regression](#/l/1-neural-networks/logistic-regression). It is small, it is fast, and you can read a weight. Its limit is the one you found: it adds up votes, and it cannot say "this input matters only when that one is off". You add that column by hand, as in Harder 1, or you use a bigger model.

### Harder exercises

1. Find by hand three numbers for "the first input is on and the second is off". Check them in Play's table. (One answer: weights 1 and −1, bias −0.5.)
2. NAND is the opposite of AND. What do you do to the three numbers of AND to get it? (Flip all three signs. The score changes sign, so every answer flips.)
3. Loop over all 16 rules with `best_on_grid`, and print the ones that stay below 4.

### Interview questions

**What does a neuron compute, and what does each part do?**
The dot product of inputs and weights, plus a bias, through an activation. The weights give the direction it responds to, the bias the threshold, and the activation the bend. Without the bend, stacked layers are no better than one.

**Why can a single neuron not learn XOR?**
Its decision border is a straight line, and XOR's yes cases lie at opposite corners. In formulas: with a no for (0, 0), the two yes conditions force a yes for (1, 1). The fix is a feature that combines the inputs, by hand or in a hidden layer.

**Your classifier's loss stays at the value of a coin flip. What do you check?**
Whether the model can express the rule at all, whether the inputs carry signal, whether scores are saturated, and whether the update has the right sign. A tiny case with a known answer separates a bug from a limit.

**Why not use a hard threshold as the activation?**
Its slope is zero almost everywhere. Training by slopes gets no direction.

**Where are the neurons in a language model?**
In the feed-forward part of each layer. Each hidden unit takes a dot product with one token's vector and applies an activation. In a gated form such as SmolLM2's, a second dot product is multiplied in.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Write what a neuron computes, and say what the weights, the bias and the activation each do.

<div slot="answer">

`output = activation(inputs · weights + bias)`. The weights say how much each input counts and in which direction. The bias sets how hard it is to say yes. The activation bends the result. A sigmoid squashes it into 0 to 1, with 0.5 at a score of zero.

</div>
</recall-q>
<recall-q id="r2">

How did you train the neuron, and why is there a minus sign in the update?

<div slot="answer">

Nudge each number up and down, see how the loss moves, divide by the distance between the two: that is the slope. Then new = old − rate × slope. The slope points to more loss, so you go the other way.

</div>
</recall-q>
<recall-q id="r3">

Why does XOR fail, what does the trained neuron answer, and what are two ways out?

<div slot="answer">

One neuron splits the inputs with one straight line, and XOR's yes cases are at opposite corners. The best setting gets 3 of 4. Training ends at 0.5 for every case, with a loss of 0.25. Ways out: add an input such as `x1 * x2`, or let other neurons make such an input, in a hidden layer.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-micrograd-video,karpathy-micrograd,goodfellow-deep-learning-ch6,geva-ff-key-value-memories"></res-list>
