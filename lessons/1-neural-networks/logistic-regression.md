---
id: 1-neural-networks/logistic-regression
title: Classical ML 2: logistic regression
build: A yes/no classifier from scratch that says when a cheap model's answer will be rejected. You train it, draw its decision boundary, and pick the threshold from what each mistake costs.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["dot-product", "probability-distribution-basics"]
widget: logistic-regression
sources:
  - McMahan et al., Ad Click Prediction: a View from the Trenches | https://research.google.com/pubs/archive/41159.pdf | 2013
  - scikit-learn 1.10 user guide, Linear Models | https://scikit-learn.org/stable/modules/linear_model.html | opened 2026-12-26
  - scikit-learn 1.10, LogisticRegression | https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html | opened 2026-12-26
  - scikit-learn 1.10 user guide, Probability calibration | https://scikit-learn.org/stable/modules/calibration.html | opened 2026-12-26
  - Zinkevich, Rules of Machine Learning | https://developers.google.com/machine-learning/guides/rules-of-ml | opened 2026-12-26
  - Anthropic, Simple probes can catch sleeper agents | https://www.anthropic.com/research/probes-catch-sleeper-agents | 2024-04-23
  - Hastie, Tibshirani and Friedman, The Elements of Statistical Learning (book page) | https://hastie.su.domains/ElemStatLearn/ | 2nd edition, 12th printing 2017
---

You run two models: a cheap one and a strong one. Most answers of the cheap one are fine, and some get rejected. If you could tell from the call which it will be, you would send the hard ones straight to the strong model. That is a yes/no question on a few numbers, and [[logistic regression|logistic-regression]] is the first thing to try on it. It gives a probability and not only a yes or no, so the *decision* stays yours. Despite the name, it is a classifier.

### What runs on this page

- **Made-up calls.** Each has a question length and an amount of attached text. We planted a rule, and drew the label "rejected" at random with the probability that the rule gives.
- **Plain Python**, and no language model. The classifier is trained in your browser.

## Predict

In a trained classifier, one more hundred words of question adds 0.8 to the score. For a call at 50% this lifts the probability of a rejection to 69%.

<predict-q id="p-odds" kind="choice">

Another call stands at 2%. It also gets one hundred words longer. Where does it land?

- At about 21%: 19 points more, like the first
- <span data-correct>At about 4%</span>
- It stays at 2%

<div slot="reveal">

**4.3%.** The weight adds the same amount to the *score*, not to the probability. In the middle a step in the score moves the probability a lot. Near 0 and near 1 it moves it little.

What does stay the same is the [[odds]], yes against no. Each hundred words multiplies them by 2.2, from 1:1 to 2.2:1, and from 2:98 to about 4.5:98.

</div>
</predict-q>

## Play

Each mark is one call. A triangle was rejected, a circle was fine. The solid line is where the classifier says yes or no. Three things to try:

1. Press **Train 100 steps** a few times and watch the line turn into place. Do the triangles and circles ever separate?
2. Move the **threshold** from 0.5 to 0.1. Which mistake becomes rarer, and which more common? Does the line turn?
3. Walk through the calls with the **Call** slider and find one where the classifier is sure and wrong.

<yesno-bench id="yb"></yesno-bench>

The player follows the call that you selected, from its two numbers to a decision. It stops twice to ask you something.

<flow-player flow="call-to-decision" input-from="#yb" title="One call, from two numbers to yes or no"></flow-player>

## The idea

### Score, probability, decision

<catch-up id="dot-product">

In this lesson: the row `[1, 4, 5]` (a constant 1, 400 words, 5,000 attached tokens) times the weights `[-7.07, 0.90, 0.86]` gives −7.07 + 3.6 + 4.3 = 0.83.

</catch-up>

Three steps, and only the first has anything trained in it:

1. **Score.** Each input times its weight, added up, as in [linear regression](#/l/1-neural-networks/linear-regression). Any number can come out.
2. **Probability.** The [[sigmoid]] squeezes the score into 0 to 1. A score of 0 becomes 0.5, and 0.83 becomes 0.70.
3. **Decision.** Your code compares the probability with a threshold: `if p >= 0.5`.

Steps 1 and 2 are [one neuron](#/l/1-neural-networks/a-neuron). What is new here is the loss that trains it, the line it draws, and how you use the number.

<catch-up id="probability-distribution-basics">

In this lesson: there are two outcomes, so one number is enough. With 0.70 for "rejected", "fine" has 0.30.

</catch-up>

### The line

The classifier is undecided where the score is 0. With two inputs, all points with score 0 form a straight line, the [[decision boundary|decision-boundary]]. The weights set its direction. The constant pushes it to and fro. Another threshold gives another line, *parallel* to the first: it moves and does not turn.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Circles below left, triangles above right, some mixed in the middle. Three parallel lines for probabilities of 0.1, 0.5 and 0.9.">
  <path class="ink" d="M26 14 L26 206 L286 206"/>
  <circle cx="56" cy="176" r="5" class="ink"/><circle cx="92" cy="186" r="5" class="ink"/><circle cx="62" cy="130" r="5" class="ink"/><circle cx="120" cy="150" r="5" class="ink"/><circle cx="168" cy="96" r="5" class="ink"/>
  <path class="ink" d="M196 60 l6 11 l-12 0 Z M240 90 l6 11 l-12 0 Z M232 34 l6 11 l-12 0 Z M176 124 l6 11 l-12 0 Z M128 104 l6 11 l-12 0 Z"/>
  <path class="ink hl" d="M60 36 L250 196"/>
  <path class="ink" d="M30 78 L176 201" stroke-dasharray="5 5"/>
  <path class="ink" d="M126 24 L284 157" stroke-dasharray="5 5"/>
  <text x="164" y="192" font-size="15">0.1</text>
  <text x="252" y="190" font-size="15">0.5</text>
  <text x="262" y="132" font-size="15">0.9</text>
  <text x="26" y="232" font-size="16" class="soft">same direction, three thresholds</text>
</svg>
</figure>

### What trains it

The loss is [cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy): minus the log of the probability given to what really happened. With the sigmoid it has a slope that you have seen before:

```python
slope_of_weight_j = average((p - y) * row[j])      # y is 1 for rejected, 0 for fine
```

It is the rule of linear regression, miss times input, without the 2. The miss is now "probability minus label". The [Loss lesson](#/l/1-neural-networks/loss-functions) shows why the rest cancels. There is no formula for the best weights here: the sigmoid sits between the weights and the miss, so "slope = 0" cannot be solved by hand. You walk downhill. The loss still has a single valley, so a small enough rate gets you to its floor from any start.

<predict-q id="i-push" kind="number" answer="-0.3" tolerance="0.005" accept="-0.3|-0.30">

A call was rejected (`y = 1`) and the classifier said 0.70. What is its miss, `p - y`?

<div slot="reveal">

**−0.3.** Negative, so the step against it raises the weights. Had the classifier said 0.99, the miss would be −0.01: this call would hardly pull at all.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. `CALLS` holds 120 rows `[1, hundreds of words, thousands of attached tokens]`, and `REJECTED` their labels. `score(row, weights)`, `sigmoid` and `cross_entropy(rows, labels, weights)` are given.

### Step 1: from a call to a probability

<py-cell id="s1-prob" title="Step 1 · score, then sigmoid" uses="yes_no">
<script type="text/x-python" data-part="starter">
def probability(row, weights):
    return ____

for length, attached in [(1, 1), (4, 5), (6, 8)]:
    row = [1, length, attached]
    print(f"{length * 100} words, {attached},000 tokens: score {score(row, WEIGHTS):6.2f}, probability {probability(row, WEIGHTS):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def probability(row, weights):
    return sigmoid(score(row, weights))

for length, attached in [(1, 1), (4, 5), (6, 8)]:
    row = [1, length, attached]
    print(f"{length * 100} words, {attached},000 tokens: score {score(row, WEIGHTS):6.2f}, probability {probability(row, WEIGHTS):.3f}")
</script>
<script type="text/x-python" data-part="check">
_p = probability([1, 2], [0, 0])
assert _p != 0, "You returned the score. Put it through sigmoid, so that it becomes a probability."
assert abs(_p - 0.5) < 1e-9, f"With all weights 0 the score is 0, and that means 0.5. Yours is {_p}."
assert abs(probability([1, 4, 5], WEIGHTS) - 0.696) < 0.001, f"For [1, 4, 5] the score is 0.83 and the probability 0.696. Yours is {probability([1, 4, 5], WEIGHTS)}."
</script>
<div data-hint>First the score of the row, then the sigmoid of that.</div>
<div data-hint><code>sigmoid(score(row, weights))</code></div>
</py-cell>

### Step 2: train it

<py-cell id="s2-train" title="Step 2 · miss times input" uses="yes_no" needs="s1-prob">
<script type="text/x-python" data-part="starter">
def gradient(rows, labels, weights):
    misses = [____ for row, y in zip(rows, labels)]        # what it said minus what happened
    return [sum(____ for m, row in zip(misses, rows)) / len(rows) for j in range(len(weights))]

def train(rows, labels, rate, steps):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        weights = [w - rate * g for w, g in zip(weights, gradient(rows, labels, weights))]
    return weights

print("rejected:", sum(REJECTED), "of", len(REJECTED))
for steps in (0, 100, 1000, 3000):
    w = train(CALLS, REJECTED, 0.2, steps)
    print(f"{steps:>5} steps", show(w), "  loss", round(cross_entropy(CALLS, REJECTED, w), 3))
right = sum((probability(row, w) >= 0.5) == bool(y) for row, y in zip(NEW_CALLS, NEW_REJECTED))
print("right on new calls:", right, "of", len(NEW_CALLS))
</script>
<script type="text/x-python" data-part="solution">
def gradient(rows, labels, weights):
    misses = [probability(row, weights) - y for row, y in zip(rows, labels)]        # what it said minus what happened
    return [sum(m * row[j] for m, row in zip(misses, rows)) / len(rows) for j in range(len(weights))]

def train(rows, labels, rate, steps):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        weights = [w - rate * g for w, g in zip(weights, gradient(rows, labels, weights))]
    return weights

print("rejected:", sum(REJECTED), "of", len(REJECTED))
for steps in (0, 100, 1000, 3000):
    w = train(CALLS, REJECTED, 0.2, steps)
    print(f"{steps:>5} steps", show(w), "  loss", round(cross_entropy(CALLS, REJECTED, w), 3))
right = sum((probability(row, w) >= 0.5) == bool(y) for row, y in zip(NEW_CALLS, NEW_REJECTED))
print("right on new calls:", right, "of", len(NEW_CALLS))
</script>
<script type="text/x-python" data-part="check">
_g = gradient([[1, 4]], [1], [0, 0])
assert _g != [0.5, 2.0], "The sign is turned round: the miss is the probability minus the label, not the label minus the probability."
assert _g != [1.0, 4.0] and _g != [-1.0, -4.0], "You used the score, or a yes/no, instead of the probability. The miss is probability(row, weights) - y."
assert _g == [-0.5, -2.0], f"For the row [1, 4] with label 1 and weights 0, the miss is 0.5 - 1 = -0.5, and the slopes are [-0.5, -2.0]. Yours are {_g}. Multiply each miss by row[j]."
_w = train(CALLS, REJECTED, 0.2, 300)
assert cross_entropy(CALLS, REJECTED, _w) < 0.46, "After 300 steps the loss should be below 0.46. Leave train as it was."
</script>
<div data-hint>The miss is the probability from step 1, minus <code>y</code>.</div>
<div data-hint>For weight <code>j</code>: <code>m * row[j]</code>.</div>
</py-cell>

The planted rule was −7, 0.8 and 0.9. From 120 calls you got −7.07, 0.90 and 0.86, and 325 of 400 new calls right. That is closer than luck usually allows: we chose this set of calls because it came out well. The lesson's script draws 12 such sets from the same rule, and the weight for length comes out anywhere between 0.42 and 1.09.

It cannot get everything right. The labels were drawn at random: a call at 70% is fine three times in ten.

### Step 3: the decision boundary

For a given length, how much attached text brings the probability to the threshold? The score at a probability `t` is `log(t / (1 - t))`, the [[logit]]: the sigmoid backwards. Set the score equal to that and solve.

<py-cell id="s3-line" title="Step 3 · where yes begins" uses="yes_no">
<script type="text/x-python" data-part="starter">
import math

def attached_at(length, weights, threshold=0.5):
    """The attached text, in thousands of tokens, where the probability equals the threshold."""
    b, w_length, w_attached = weights
    cut = ____                                             # the score that means `threshold`
    return ____                                            # b + w_length * length + w_attached * ? = cut

for threshold in (0.1, 0.5, 0.9):
    line = [round(attached_at(length, WEIGHTS, threshold), 1) for length in (1, 3, 5)]
    print(f"threshold {threshold}: at 100, 300, 500 words the line is at {line} thousand tokens")
</script>
<script type="text/x-python" data-part="solution">
import math

def attached_at(length, weights, threshold=0.5):
    """The attached text, in thousands of tokens, where the probability equals the threshold."""
    b, w_length, w_attached = weights
    cut = math.log(threshold / (1 - threshold))            # the score that means `threshold`
    return (cut - b - w_length * length) / w_attached      # b + w_length * length + w_attached * ? = cut

for threshold in (0.1, 0.5, 0.9):
    line = [round(attached_at(length, WEIGHTS, threshold), 1) for length in (1, 3, 5)]
    print(f"threshold {threshold}: at 100, 300, 500 words the line is at {line} thousand tokens")
</script>
<script type="text/x-python" data-part="check">
_a = attached_at(2, [-6, 1, 2])
assert abs(_a - 2) < 1e-9, f"With the weights -6, 1 and 2, a length of 2 needs an attachment of 2: -6 + 2 + 2 * 2 = 0. Yours is {_a}. At a threshold of 0.5 the score is 0, not 0.5."
_t = attached_at(3, WEIGHTS, 0.9)
assert abs(sigmoid(score([1, 3, _t], WEIGHTS)) - 0.9) < 1e-6, f"The point on your line for 0.9 gets the probability {sigmoid(score([1, 3, _t], WEIGHTS)):.3f}. The score that means t is math.log(t / (1 - t))."
</script>
<div data-hint>The text above gives <code>cut</code>: <code>math.log(threshold / (1 - threshold))</code>.</div>
<div data-hint>Move <code>b</code> and <code>w_length * length</code> to the other side, then divide by <code>w_attached</code>.</div>
</py-cell>

At 300 words the line lies at 2.5, 5.1 and 7.6 thousand tokens for thresholds of 0.1, 0.5 and 0.9. The three lines keep the same distance everywhere.

### Step 4: the threshold is a price

0.5 is a habit, not a law. Say a rejected answer costs you 10 (an angry user) and a call to the strong model that was not needed costs 1. At probability `p`, *not* escalating costs `10 * p` on average, and escalating costs `1 * (1 - p)`. Escalate as soon as the first is larger.

<py-cell id="s4-cost" title="Step 4 · choose the threshold from two costs" uses="yes_no" needs="s1-prob">
<script type="text/x-python" data-part="starter">
MISSED, NEEDLESS = 10, 1            # a rejected answer shown, a strong call for nothing

def threshold_for(missed, needless):
    return ____                     # the p where missed * p equals needless * (1 - p)

def total_cost(rows, labels, threshold):
    total = 0
    for row, y in zip(rows, labels):
        escalate = probability(row, WEIGHTS) >= threshold
        if y and not escalate:
            total += MISSED
        if ____:                    # escalated, and the cheap answer would have been fine
            total += NEEDLESS
    return total

best = threshold_for(MISSED, NEEDLESS)
for t in (0.5, 0.3, best, 0.03):
    print(f"threshold {t:.3f}: cost {total_cost(NEW_CALLS, NEW_REJECTED, t)}")
</script>
<script type="text/x-python" data-part="solution">
MISSED, NEEDLESS = 10, 1            # a rejected answer shown, a strong call for nothing

def threshold_for(missed, needless):
    return needless / (missed + needless)       # the p where missed * p equals needless * (1 - p)

def total_cost(rows, labels, threshold):
    total = 0
    for row, y in zip(rows, labels):
        escalate = probability(row, WEIGHTS) >= threshold
        if y and not escalate:
            total += MISSED
        if escalate and not y:      # escalated, and the cheap answer would have been fine
            total += NEEDLESS
    return total

best = threshold_for(MISSED, NEEDLESS)
for t in (0.5, 0.3, best, 0.03):
    print(f"threshold {t:.3f}: cost {total_cost(NEW_CALLS, NEW_REJECTED, t)}")
</script>
<script type="text/x-python" data-part="check">
assert abs(threshold_for(1, 1) - 0.5) < 1e-9, f"When both mistakes cost the same, the threshold is 0.5. Yours is {threshold_for(1, 1)}."
_t = threshold_for(10, 1)
assert _t < 0.5, f"A miss is ten times dearer, so escalate early: the threshold must be below 0.5. Yours is {_t:.3f}. The cost of a needless call belongs on top."
assert abs(_t - 1 / 11) < 1e-9, f"10 * p = 1 * (1 - p) gives p = 1/11, about 0.091. Yours is {_t:.3f}."
assert total_cost(NEW_CALLS, NEW_REJECTED, 0) == 242, f"With a threshold of 0 everything is escalated: 242 needless calls at 1 each. Yours costs {total_cost(NEW_CALLS, NEW_REJECTED, 0)}. Charge NEEDLESS only when escalate is true and y is 0."
assert total_cost(NEW_CALLS, NEW_REJECTED, 0.5) == 481, f"At 0.5 there are 45 misses and 31 needless calls: 481. Yours is {total_cost(NEW_CALLS, NEW_REJECTED, 0.5)}."
</script>
<div data-hint>Solve <code>missed * p = needless - needless * p</code> for <code>p</code>.</div>
<div data-hint><code>needless / (missed + needless)</code> and <code>escalate and not y</code>.</div>
</py-cell>

481 at the habit of 0.5, and 169 at 1/11 = 0.091. Same weights, same calls. At 0.5 the classifier made 76 mistakes, and at 0.091 it made 133, but cheap ones. How to describe the two kinds of mistakes is the next lesson: [precision, recall and the confusion matrix](#/l/1-neural-networks/metrics-precision-recall).

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="A scale from 0 to 1. The threshold sits at 0.091, not at 0.5, because a miss costs 10 and a needless call 1.">
  <path class="ink" d="M20 60 L420 60 M20 52 L20 68 M420 52 L420 68"/>
  <path class="ink hl" d="M56 36 L56 80"/>
  <path class="ink no" d="M206 46 L234 74"/>
  <text x="64" y="40" font-size="18">0.091: escalate from here</text>
  <text x="206" y="98" font-size="16" class="soft">0.5</text>
  <text x="20" y="122" font-size="16" class="soft">a miss costs 10, a needless call 1</text>
</svg>
</figure>

This only works if 0.09 really means 9 in 100. That is what the first experiment breaks.

## Break it

<break-it id="b1">

**Experiment 1: throw away most of the boring rows.** Of 10,000 calls, 490 were rejected: 4.9%. To save time you keep all rejected calls and only one in ten of the others, 1,441 rows, and train on those.

<predict-q id="b1-p" kind="choice">

You run the classifier on the real traffic. What rejection rate does it predict on average, when the truth is 4.9%?

- About 5%
- About 10%
- <span data-correct>About 25%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · thinned rows" uses="yes_no">
<script type="text/x-python" data-part="starter">
import math

everything = fit_counts(TRAFFIC)                                     # TRAFFIC: (length, rejected, fine)
thinned = fit_counts([(x, yes, no * 0.1) for x, yes, no in TRAFFIC])
repaired = [thinned[0] + math.log(0.1), thinned[1]]                  # only the constant moves

print("                    constant  per 100 words")
for name, w in (("all rows", everything), ("1 in 10 fine rows", thinned), ("repaired", repaired)):
    print(f"{name:<18}", show(w), f"  average guess {average_guess(TRAFFIC, w):.3f}",
          f"  at 500 words {sigmoid(w[0] + 5 * w[1]):.2f}")
</script>
</py-cell>

<div slot="why">

**24.5%, five times too high.** A call with 500 words is said to fail at 86%, and really fails at 38%. The classifier is right about the data you showed it. In that data a third was rejected.

Look at the weights. The slope is the same, 0.90. All the damage sits in the constant. Keeping one fine call in ten multiplied the odds by 10 for every call, and that adds `log(10)` = 2.3 to every score. So add `log(0.1)` to the constant and you are back at 4.9%. The other repair is to count each kept fine row ten times in the loss.

The *order* of the calls never changed. If you only sort them, you will not notice. If you compare with 0.091, or multiply by money, you will. The same happens when you "balance the classes" to make both labels equally common.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: perfect data.** Six calls. All those below 300 words were fine, all above were rejected. No exceptions. You train for 100, 1,000 and 10,000 steps.

<predict-q id="b2-p" kind="choice">

What do the weights do?

- They settle after about 1,000 steps
- <span data-correct>They keep growing for as long as you train</span>
- Training fails with an error

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · no exceptions" uses="yes_no" needs="s1-prob,s2-train">
<script type="text/x-python" data-part="starter">
rows, labels = CLEAN
for steps in (100, 1000, 10000):
    w = train(rows, labels, 1.0, steps)
    print(f"{steps:>6} steps", show(w), f"  loss {cross_entropy(rows, labels, w):.4f}",
          f"  line at {-w[0] / w[1]:.2f}", f"  320 words: {probability([1, 3.2], w):.2f}")
</script>
</py-cell>

<div slot="why">

They grow: 2.1, 4.9, 9.0 for the slope. The line stands nearly still at 300 words. But every row is on its right side, so making all scores larger always lowers the loss a little more. There is no best answer, only a direction.

The probabilities pay for it. At 320 words the answer goes from 0.66 to 0.88, and nobody has given the classifier any new information. Six calls cannot justify that.

In real life this happens with few rows and many columns, or with a column that gives the answer away. A probability of 0.999 is a reason to look for a [leak](#/l/1-neural-networks/overfitting-and-splits). The cure for the weights is a penalty, in Go deeper.

</div>
</break-it>

## In real models

- **The last layer of a language model is this, with many classes.** For every token it knows, it computes one score as a dot product, and [softmax](#/l/1-neural-networks/logarithms-and-exponents) turns the scores into probabilities. With two classes, softmax *is* the sigmoid of the difference between the two scores.
- **Probes.** To ask what a network represents inside, people train a linear classifier on the numbers within a layer. It is called a [[linear probe|linear-probe]]. Anthropic used "linear classifiers" on a layer's activations to predict when a model with a planted backdoor would misbehave, and reports an AUROC above 99% (a score for ranking: 50% is chance, 100% is perfect). They warn that the models were made for the test, and that the signal may be an artifact of how the backdoor was put in.
- **Routers, filters and fallbacks.** A few features and a probability are enough for "escalate?", "is this spam?" or "will this call time out?". It is a handful of multiplications, so it costs almost nothing next to a model call. See [Routing](#/l/12-production/routing-cheap-and-strong) for the larger design. For text, one weight per word is a strong baseline: you can see it at work in [Classification at scale](#/l/8-building/project-classification-at-scale).
- **Ads.** The company below made predictions many billions of times a day with this model. Read its problem first, and use what Experiment 1 taught you.

<wild-card id="google-ads-click-prediction" ask></wild-card>

<right-now checked="2026-12-26">

**The library version, scikit-learn 1.10.** <claim-tag kind="documented"></claim-tag>

| Setting of `LogisticRegression` | Default | Why you care |
|---|---|---|
| `alpha` | 1.0 | A penalty on large weights is **on** by default. `alpha=0` switches it off |
| `C` | deprecated | The old spelling, `alpha = 1/C`. It will be removed in 1.14 |
| `max_iter` | 100 | The solver may stop before it is done |
| `class_weight` | `None` | `"balanced"` counts rare classes more. Experiment 1 tells you what that does to the probabilities |

We read the page and did not run the library. Sources: [LogisticRegression](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html) · [Linear Models](https://scikit-learn.org/stable/modules/linear_model.html)

</right-now>

**What to do with this as an engineer**

1. Let the model give a probability. Keep the threshold in config, with the two costs written next to it.
2. If you drop or reweight rows, repair the constant, and compare the average guess with the real rate.
3. Watch the average guess in production against the average outcome. It is the cheapest drift alarm you can have.

## Go deeper

### Reading a weight

A probability `p` has the odds `p / (1 - p)`. The score is the log of the odds. So adding 0.9 to the score multiplies the odds by `exp(0.9)`, about 2.5.

| Weight | Odds are multiplied by |
|---|---|
| 0.7 | 2.0 |
| 0.9 | 2.5 |
| 2.3 | 10 |
| −0.7 | 0.5 |

"One hundred words more make a rejection 2.5 times as likely" is wrong. The *odds* rise 2.5 times. For rare events the two are nearly the same, and at 50% they are not. Also check the unit: with length in words instead of hundreds, the same model has a weight of 0.009. And the warning from [linear regression](#/l/1-neural-networks/linear-regression) holds here too: two columns that say the same thing share their weight at random.

### How it looks in a paper

$$p = \sigma(w \cdot x), \qquad \nabla \ell(w) = (p - y)\,x$$

`w · x` is your `score`, σ the sigmoid. `ℓ` is the loss of one example and `∇ℓ` the list of its slopes, one per weight: your miss times the row. Google's ad paper gives exactly this gradient and adds that it "is all we will need for optimization purposes".

### Why the average comes out right

At the end of training every slope is zero. Take the slope of the constant, whose input is always 1: `average(p - y) = 0`. So on the training rows **the average guess equals the real rate**. You can check it in step 2: 46 of 120 is 0.383, and the trained classifier's average guess is 0.384 after 3,000 steps.

The same holds for every yes/no column: among the rows where it is 1, the average guess is right. Google's *Rules of Machine Learning* makes this point, with two conditions: "no regularization" and an algorithm that "has converged".

This is also why thinning did its damage: the classifier dutifully matched the rate of the thinned data.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Thinning the no rows adds 2.3 to every score. Adding log of 0.1 to the constant takes it away again.">
  <text x="14" y="32" font-size="19">1 in 10 "no" rows kept</text>
  <path class="ink" d="M206 26 L246 26 M236 19 L248 26 L236 33"/>
  <text x="258" y="32" font-size="19">every score + 2.3</text>
  <text x="14" y="82" font-size="19">constant + log(0.1)</text>
  <path class="ink" d="M206 76 L246 76 M236 69 L248 76 L236 83"/>
  <text x="258" y="82" font-size="19">every score − 2.3</text>
  <path class="ink hl" d="M12 92 Q210 100 410 91"/>
  <text x="14" y="120" font-size="16" class="soft">the order of the calls never moved</text>
</svg>
</figure>

### Exercise: is 30% really 30%?

A classifier is [[calibrated|calibration]] when, among the calls it gave about 30%, about 30% are rejected. The average being right does not guarantee it. Sort the calls into five buckets by probability, and compare what was said with what happened.

<py-cell id="d1-buckets" title="Exercise · said against happened" uses="yes_no" needs="s1-prob">
<script type="text/x-python" data-part="starter">
def buckets(rows, labels, weights):
    piles = [[] for _ in range(5)]
    for row, y in zip(rows, labels):
        p = probability(row, weights)
        piles[min(int(p * 5), 4)].append((p, y))          # 0 to 0.2 is pile 0, and so on
    table = []
    for pile in piles:
        if pile:
            said = ____                                   # the average probability in this pile
            happened = ____                               # the share that was rejected
            table.append((len(pile), said, happened))
    return table

doubled = [2 * w for w in WEIGHTS]
for name, w in (("trained weights", WEIGHTS), ("all weights doubled", doubled)):
    print(name, " loss", round(cross_entropy(NEW_CALLS, NEW_REJECTED, w), 3))
    for count, said, happened in buckets(NEW_CALLS, NEW_REJECTED, w):
        print(f"   {count:>4} calls   said {said:.2f}   happened {happened:.2f}")
</script>
<script type="text/x-python" data-part="solution">
def buckets(rows, labels, weights):
    piles = [[] for _ in range(5)]
    for row, y in zip(rows, labels):
        p = probability(row, weights)
        piles[min(int(p * 5), 4)].append((p, y))          # 0 to 0.2 is pile 0, and so on
    table = []
    for pile in piles:
        if pile:
            said = sum(p for p, _ in pile) / len(pile)    # the average probability in this pile
            happened = sum(y for _, y in pile) / len(pile)     # the share that was rejected
            table.append((len(pile), said, happened))
    return table

doubled = [2 * w for w in WEIGHTS]
for name, w in (("trained weights", WEIGHTS), ("all weights doubled", doubled)):
    print(name, " loss", round(cross_entropy(NEW_CALLS, NEW_REJECTED, w), 3))
    for count, said, happened in buckets(NEW_CALLS, NEW_REJECTED, w):
        print(f"   {count:>4} calls   said {said:.2f}   happened {happened:.2f}")
</script>
<script type="text/x-python" data-part="check">
_b = buckets([[1], [1], [1], [1]], [1, 0, 0, 0], [0])
assert len(_b) == 1 and _b[0][0] == 4, f"Four rows with the same probability belong in one pile. Yours gave {_b}."
assert abs(_b[0][1] - 0.5) < 1e-9, f"All four rows were given 0.5, so 'said' is 0.5. Yours is {_b[0][1]}. Average the probabilities, the first item of each pair, and divide by the size of the pile."
assert abs(_b[0][2] - 0.25) < 1e-9, f"One of the four was rejected, so 'happened' is 0.25. Yours is {_b[0][2]}. Average the labels, the second item."
_two = buckets([[-3], [-3], [3], [3]], [0, 1, 1, 1], [1])
assert [t[2] for t in _two] == [0.5, 1.0], f"Two piles of two rows: 1 of 2 was rejected in the first and 2 of 2 in the second. Yours says {[t[2] for t in _two]}. Divide by the size of the pile, not by all rows."
</script>
<div data-hint>Each pile holds pairs <code>(p, y)</code>. Both gaps are averages over the pile.</div>
<div data-hint><code>sum(p for p, _ in pile) / len(pile)</code>, and the same with <code>y</code>.</div>
</py-cell>

The trained weights are close in every bucket: 0.07 said and 0.08 happened, 0.92 and 0.94. With all weights doubled the boundary is *exactly the same*, so accuracy at 0.5 does not change. But the loss rises from 0.379 to 0.446: calls given 0.03 are rejected at 0.11, and calls given 0.95 at 0.88. It has become overconfident, like the weights in Experiment 2.

Our classifier looks good because the data was made by a rule of the same shape. scikit-learn's guide says that logistic regression is "more likely to return well calibrated predictions by itself", and ties the good result in its plot to data that fits the model and to a well-chosen penalty. Measure yours. With the middle buckets at about 50 calls each, a gap of a few points means nothing.

### Exercise: a price on large weights

Add `penalty / 2 * w * w` to the loss for every weight but the constant. Its slope is `penalty * w`: a steady pull towards zero, stronger for larger weights. Statisticians call it L2 regularisation. It is the idea of [ridge regression](#/l/1-neural-networks/linear-regression), inside a loop.

<py-cell id="d2-penalty" title="Exercise · weights that settle" uses="yes_no" needs="s1-prob,s2-train">
<script type="text/x-python" data-part="starter">
def train_with_penalty(rows, labels, rate, steps, penalty):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        slopes = gradient(rows, labels, weights)
        for j in range(____, len(weights)):               # leave the constant alone
            slopes[j] += ____
        weights = [w - rate * s for w, s in zip(weights, slopes)]
    return weights

for penalty in (0, 0.1):
    for steps in (1000, 10000):
        w = train_with_penalty(*CLEAN, 0.5, steps, penalty)
        print(f"penalty {penalty:<4}{steps:>6} steps", show(w), f"  320 words: {probability([1, 3.2], w):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def train_with_penalty(rows, labels, rate, steps, penalty):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        slopes = gradient(rows, labels, weights)
        for j in range(1, len(weights)):                  # leave the constant alone
            slopes[j] += penalty * weights[j]
        weights = [w - rate * s for w, s in zip(weights, slopes)]
    return weights

for penalty in (0, 0.1):
    for steps in (1000, 10000):
        w = train_with_penalty(*CLEAN, 0.5, steps, penalty)
        print(f"penalty {penalty:<4}{steps:>6} steps", show(w), f"  320 words: {probability([1, 3.2], w):.2f}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = train_with_penalty(*CLEAN, 0.5, 2000, 0.1), train_with_penalty(*CLEAN, 0.5, 6000, 0.1)
assert abs(_a[1] - _b[1]) < 0.01, f"With a penalty the weight should settle. After 2,000 and 6,000 steps yours is {_a[1]:.3f} and {_b[1]:.3f}. Add penalty * weights[j] to the slope: with a minus, the weights are pushed away from zero."
assert abs(_a[1] - 1.482) < 0.01, f"The slope should settle at 1.48. Yours is {_a[1]:.3f}. Is the penalty times the weight, and is the constant left out? range(1, ...)."
</script>
<div data-hint>The constant is weight 0, so start at 1.</div>
<div data-hint><code>penalty * weights[j]</code></div>
</py-cell>

Without the penalty the slope is at 7.7 after 10,000 steps and still rising. With 0.1 it stands at 1.48 after 1,000 steps and after 10,000, and the call with 320 words gets a modest 0.57. A penalty has a cost: it pulls real effects towards zero as well, and with it the average-guess rule above no longer holds for every column. Choose it on kept-aside data.

### What a straight line cannot do

The score adds up votes. It cannot say "long questions are hard *only when* something is attached", nor "both very short and very long questions fail". You can add such a column yourself: `length * attached`, or `length ** 2`. The boundary in the original two inputs then bends. When you no longer know which columns to add, use [decision trees](#/l/1-neural-networks/decision-trees) for tables, or [a network](#/l/1-neural-networks/an-mlp), whose earlier layers make the columns and whose last layer is the classifier you just wrote.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Average guess far from the real rate | Rows were thinned, or classes "balanced" | Compare the two averages. Repair the constant or weigh the rows |
| Loss is `inf` or `nan` | `log(0)`: a probability rounded to 0 or 1 | Compute the loss from the score. See [the overflow lesson](#/l/1-neural-networks/logarithms-and-exponents) |
| Weights differ between your code and the library | The library's default penalty | Switch the penalty off and compare again |
| 99% accuracy | 1% of rows are "yes", and it always says no | Count the four outcomes, not one share |
| Probabilities of 0.999 on few rows | A column that knows the answer, or perfect separation | Drop the strongest column and look at the change |
| Escalation doubles after a deploy | The threshold was kept while the model changed | A threshold belongs to one model version. Store them together |

### In production

- **Labels arrive late and are biased by your decisions.** Once you escalate a call, you never learn whether the cheap answer would have been fine. Send a small random share to the cheap model anyway, or your next training set only holds easy calls.
- **Store features at decision time.** Computing them again later, from data that has changed, trains on numbers the live system never saw.
- **It is easy to explain.** Each weight times its input is that input's vote, and you can log all of them for one decision. Google's rule 14 gives this as a reason to start here: "Starting with an interpretable model makes debugging easier."

### Harder exercises

1. Repair Experiment 1 the other way: pass each thinned "fine" count to `fit_counts` with a weight of 10. Compare the weights with those from all rows.
2. Add a column `length * attached` to `CALLS` and train with a rate that does not explode. Does the loss on `NEW_CALLS` fall? Should it, given the planted rule?
3. The strong model gets dearer: a needless call now costs 3. What is the new threshold, and what does it do to the cost on `NEW_CALLS`?

### Interview questions

**Why not use linear regression for a yes/no label?**
Its output is not limited to 0 to 1, and a call far on the right side of the line would count as a large miss and pull the line towards it. The sigmoid with cross-entropy fixes both: the output is a probability, and a call that is confidently right hardly pulls.

**Your classes are 1% and 99%. What do you do?**
First ask what the output is for. If you rank, or compare with a cost-based threshold, plain training often does the job. If training is slow, thin the large class and repair the constant or weigh the rows. Never report accuracy alone, and move the threshold before you touch the data.

**Is your threshold of 0.5 right?**
Only when both mistakes cost the same and the probabilities are calibrated. Otherwise it is the cost of a false alarm divided by the sum of both costs. In this lesson 10 against 1 gives 0.091, and the total cost fell from 481 to 169.

**The model says 86% and it happens 38% of the time, but the ranking is perfect. What happened?**
The constant is off, probably because the "no" rows were thinned or reweighted. Adding the log of the kept share to the constant repairs it. If only the extremes are wrong, the weights are too large: penalise them, or fit a correction on kept-aside data.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three steps from a call's numbers to a decision. Which of them is trained, and which belongs to you?

<div slot="answer">

Score: inputs times weights, added up. Probability: the sigmoid of the score. Decision: compare with a threshold. The weights of the score are trained. The threshold is yours: false-alarm cost divided by the sum of both costs.

</div>
</recall-q>
<recall-q id="r2">

You train on all "yes" rows and one in ten "no" rows. What is wrong with the probabilities, what is still right, and how do you repair them?

<div slot="answer">

They are far too high: the odds are ten times too large. The order of the calls, and the weights of the inputs, are still right. Add `log(0.1)` to the constant, or count each kept "no" row ten times during training.

</div>
</recall-q>
<recall-q id="r3">

What is the slope of the cross-entropy loss for one weight, and what does it tell you about the average guess at the end of training?

<div slot="answer">

The average of (probability − label) × input. For the constant the input is always 1, so when that slope reaches zero, the average guess equals the real rate on the training rows, as long as the constant has no penalty.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-ad-click-prediction,sklearn-linear-models,sklearn-calibration,elements-of-statistical-learning,anthropic-probes-sleeper-agents,google-rules-of-ml"></res-list>
