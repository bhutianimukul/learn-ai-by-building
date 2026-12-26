---
id: 1-neural-networks/loss-functions
title: Loss
build: Mean squared error, mean absolute error and cross-entropy in a few lines each. You find what each one makes a model answer, watch one of them stop teaching, and compute the loss of a chat reply the way fine-tuning does.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["training-vs-inference", "probability-distribution-basics"]
widget: loss-functions
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 6 | https://www.deeplearningbook.org/contents/mlp.html | 2016
  - PyTorch documentation, CrossEntropyLoss | https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html | opened 2026-12-26
  - PyTorch documentation, MSELoss | https://docs.pytorch.org/docs/2.16/generated/torch.nn.MSELoss.html | opened 2026-12-26
  - PyTorch documentation, HuberLoss | https://docs.pytorch.org/docs/2.16/generated/torch.nn.HuberLoss.html | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Hugging Face TRL documentation, SFT Trainer | https://huggingface.co/docs/trl/sft_trainer | opened 2026-12-26
  - Hugging Face Diffusers documentation, Train a diffusion model | https://huggingface.co/docs/diffusers/tutorials/basic_training | opened 2026-12-26
---

Training changes a model's numbers until one number, the [[loss]], is as low as it gets. So the loss is the specification. The model does not know what you wanted. It knows what you charged it for. In this lesson you write the two losses behind most models, see what each one punishes, and see the same data give two different "right" answers.

### What runs on this page

- **Made-up data**: five reply times and a six-token chat. Small numbers, so that you can check them by hand.
- **Plain Python.** No model is trained by a library here. The training in Break it is a loop of one line on one number.

## Predict

Five replies of a service took 9, 10, 10, 11 and 60 seconds. You train the simplest model there is: it always answers with the same number of seconds. Its loss is the miss, squared, averaged over the five replies.

<predict-q id="p-best" kind="number" answer="20" tolerance="0.5">

Which number does training end at?

<div slot="reveal">

**20.** No reply took anything like 20 seconds. Four took about 10 and one took 60. But 20 is their average (100 ÷ 5), and squaring the miss always leads to the average.

Charge for the plain miss instead, without squaring, and the same training ends at 10. Same data, same model, another loss, another answer. You will compute both.

</div>
</predict-q>

## Play

Two benches. Three things to try:

1. In the first, move **the slowest reply** from 60 to 120. Which of the two best answers moves, and which stays?
2. Look at the shares. Who owns the squared loss?
3. In the second bench, pull the score far to the left: the model is now sure of the wrong answer. Compare the two **pushes**. A push is how hard the loss tells the model to change.

<loss-bench id="lb"></loss-bench>

The player takes your five replies and your guess through both losses. It stops twice to ask you something.

<flow-player flow="who-owns-the-loss" input-from="#lb" title="One guess, five replies, two losses"></flow-player>

## The idea

### A loss is a price list

<catch-up id="training-vs-inference">

In this lesson: training is the part where the numbers change. The loss decides in which direction.

</catch-up>

For every example, a loss function turns "what the model said" and "what was true" into a price. Training lowers the average price. When the answer is a **number**, such as seconds or euros, two price lists are common:

| Miss | Absolute: the miss | Squared: the miss × the miss |
|---|---|---|
| 1 second | 1 | 1 |
| 10 seconds | 10 | 100 |
| 50 seconds | 50 | 2,500 |

Averaged over the examples they are called mean absolute error and [[mean squared error]], or MSE. With squares, one miss of 50 costs as much as 2,500 misses of 1. So the model gives up a little on everybody to come closer to the one reply far away. Such a far-away value is an [[outlier]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Four replies near 10 and one at 60 on a line. The absolute loss picks the middle one, 10. The squared loss picks the average, 20, pulled towards 60.">
  <path class="ink" d="M14 120 Q150 123 286 119"/>
  <circle cx="54" cy="120" r="4" class="ink"/><circle cx="60" cy="112" r="4" class="ink"/><circle cx="60" cy="126" r="4" class="ink"/><circle cx="66" cy="120" r="4" class="ink"/>
  <circle cx="262" cy="120" r="4" class="ink"/>
  <text x="250" y="148" font-size="17">60</text>
  <text x="8" y="40" font-size="18">absolute: 10</text>
  <path class="ink" d="M58 48 L60 98 M54 90 L60 100 L66 90"/>
  <text x="120" y="76" font-size="18">squared: 20</text>
  <path class="ink hl" d="M118 82 Q104 90 100 110 M95 102 L100 112 L107 104"/>
  <path class="ink" d="M250 104 Q180 84 118 104" stroke-dasharray="5 5"/>
  <text x="14" y="186" font-size="16" class="soft">squares let one far reply</text>
  <text x="14" y="206" font-size="16" class="soft">pull the answer towards it</text>
</svg>
</figure>

Squared error leads to the **mean**, the average. Absolute error leads to the **median**, the value in the middle when you sort. You know this pair from monitoring: average latency against p50. Choosing a loss is choosing which of them your model reports.

<predict-q id="i-share" kind="number" answer="2500" tolerance="0">

The guess is 10 and the true value is 60. What does this one reply cost under the squared loss?

<div slot="reveal">

**2,500**, which is 50 × 50. The other four cost 1, 0, 0 and 1. The average is 2,502 ÷ 5 = 500.4, and 99.9% of it comes from one reply.

</div>
</predict-q>

### When the answer is a choice

A language model does not answer with a number of seconds. It gives every possible next token a raw score, and [[softmax]] turns the list of scores into probabilities. The usual price is minus the logarithm of the probability it gave to the token that really came. This is [[cross-entropy]].

<catch-up id="probability-distribution-basics">

In this lesson: only one entry of the model's list is used, the probability of the right answer. We call it `p`.

</catch-up>

| `p`, given to the right answer | Squared: `(1 - p) ** 2` | Cross-entropy: `-log(p)` |
|---|---|---|
| 0.9 | 0.01 | 0.105 |
| 0.5 | 0.25 | 0.693 |
| 0.1 | 0.81 | 2.303 |
| 0.01 | 0.980 | 4.605 |
| 0.001 | 0.998 | 6.908 |

Read the last three rows. Going from "unlikely" to "practically impossible" hardly changes the squared price, because it can never pass 1. Cross-entropy adds 2.3 for each factor of ten, without end. It punishes one thing above all: being **confident and wrong**.

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="Two curves against p. The squared price flattens near 1 as p goes to 0. Cross-entropy keeps climbing as p goes to 0.">
  <path class="ink" d="M40 16 L40 150 L420 150"/>
  <text x="396" y="174" font-size="17">p = 1</text><text x="30" y="174" font-size="17">p = 0</text>
  <path class="ink" d="M42 116 C130 122 230 142 410 149"/>
  <path class="ink hl" d="M46 14 C52 70 90 112 200 134 C270 144 340 148 410 149"/>
  <text x="78" y="44" font-size="19">-log(p): no ceiling</text>
  <text x="196" y="112" font-size="19">squared: stops at 1</text>
  <path class="ink" d="M192 108 Q150 106 112 118 M122 110 L111 119 L125 121"/>
</svg>
</figure>

Why a logarithm, and what the number means as "surprise", is the subject of [Entropy and cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy). Here we use it and compare it.

## Code along

Four steps. Replace each `____` and press **Run**. `SECONDS` is `[9, 10, 10, 11, 60]`.

### Step 1: two price lists

<py-cell id="s1-prices" title="Step 1 · squared and absolute" uses="loss_desk">
<script type="text/x-python" data-part="starter">
def squared(guess, actual):
    return ____                          # the miss, times itself

def absolute(guess, actual):
    return ____                          # the size of the miss, never negative

def mean_loss(loss, guess, actuals):
    return sum(loss(guess, a) for a in actuals) / ____

for guess in (10, 20):
    print("always answer", guess)
    print("   mean squared error: ", mean_loss(squared, guess, SECONDS))
    print("   mean absolute error:", mean_loss(absolute, guess, SECONDS))
</script>
<script type="text/x-python" data-part="solution">
def squared(guess, actual):
    return (guess - actual) ** 2         # the miss, times itself

def absolute(guess, actual):
    return abs(guess - actual)           # the size of the miss, never negative

def mean_loss(loss, guess, actuals):
    return sum(loss(guess, a) for a in actuals) / len(actuals)

for guess in (10, 20):
    print("always answer", guess)
    print("   mean squared error: ", mean_loss(squared, guess, SECONDS))
    print("   mean absolute error:", mean_loss(absolute, guess, SECONDS))
</script>
<script type="text/x-python" data-part="check">
assert squared(10, 60) == 2500, f"The miss is 50, so squared(10, 60) should be 2500. Yours is {squared(10, 60)!r}. Subtract first, then square: (guess - actual) ** 2."
assert absolute(10, 60) == 50, f"absolute(10, 60) should be 50. Yours is {absolute(10, 60)!r}. A miss below and a miss above both cost money: abs(guess - actual)."
assert absolute(60, 10) == 50, "absolute(60, 10) should be 50 too."
assert mean_loss(absolute, 0, [2, 4]) == 3, f"The mean of 2 and 4 is 3. Yours is {mean_loss(absolute, 0, [2, 4])!r}. Divide by the number of examples, len(actuals), so that the loss does not grow with the size of the data."
</script>
<div data-hint>The miss is <code>guess - actual</code>. Squaring is <code>** 2</code>, and <code>abs(...)</code> drops the sign.</div>
<div data-hint>A mean divides by how many there are: <code>len(actuals)</code>.</div>
</py-cell>

The two losses disagree. By squares, 20 is the better answer (400.4 against 500.4). By plain misses, 10 is better (10.4 against 16). "Which model is better?" has no answer until you say which loss.

### Step 2: let the loss choose

Try every answer from 0.0 to 100.0 and keep the cheapest. Real training walks downhill instead of trying everything. That is [Gradient descent](#/l/1-neural-networks/gradient-descent), and it ends in the same place here.

<py-cell id="s2-best" title="Step 2 · the answer each loss wants" uses="loss_desk" needs="s1-prices">
<script type="text/x-python" data-part="starter">
def best_guess(loss, actuals):
    guesses = [g / 10 for g in range(1001)]            # 0.0, 0.1, ... 100.0
    return min(guesses, key=lambda g: ____)            # the price of always answering g

print("squared wants: ", best_guess(squared, SECONDS))
print("absolute wants:", best_guess(absolute, SECONDS))
print("mean:  ", sum(SECONDS) / len(SECONDS))
print("median:", sorted(SECONDS)[len(SECONDS) // 2])
</script>
<script type="text/x-python" data-part="solution">
def best_guess(loss, actuals):
    guesses = [g / 10 for g in range(1001)]            # 0.0, 0.1, ... 100.0
    return min(guesses, key=lambda g: mean_loss(loss, g, actuals))

print("squared wants: ", best_guess(squared, SECONDS))
print("absolute wants:", best_guess(absolute, SECONDS))
print("mean:  ", sum(SECONDS) / len(SECONDS))
print("median:", sorted(SECONDS)[len(SECONDS) // 2])
</script>
<script type="text/x-python" data-part="check">
_a, _b = best_guess(squared, SECONDS), best_guess(absolute, SECONDS)
assert _a != _b, f"Both losses gave {_a}. Use the `loss` that was passed in, not one fixed loss: mean_loss(loss, g, actuals)."
assert _a == 20 and _b == 10, f"Squared should want 20.0 and absolute 10.0. You got {_a} and {_b}. The key is the average price of answering g for everything: mean_loss(loss, g, actuals)."
assert best_guess(squared, [1, 2, 9]) == 4, f"For [1, 2, 9] the squared loss wants the mean, 4. You got {best_guess(squared, [1, 2, 9])}. Use the `actuals` that were passed in, not SECONDS."
</script>
<div data-hint><code>min</code> calls the key with each candidate <code>g</code>. It should return the loss when the model always answers <code>g</code>.</div>
<div data-hint>You wrote that function in step 1: <code>mean_loss(loss, g, actuals)</code>.</div>
</py-cell>

Mean and median came out, and nobody asked for them. They are what those two price lists mean. A real model does the same for every input: with squared error it learns the average outcome *for inputs like this one*.

### Step 3: the price of a probability

<py-cell id="s3-choice" title="Step 3 · two prices for the same p" uses="loss_desk">
<script type="text/x-python" data-part="starter">
import math

def squared_choice(p):
    return ____                          # how far p is from 1, squared

def cross_entropy(p):
    return ____                          # minus the logarithm of p

print("   p       squared   cross-entropy")
for p in (0.9, 0.5, 0.1, 0.01, 0.001):
    print(f"{p:<8}{squared_choice(p):>9.3f}{cross_entropy(p):>12.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def squared_choice(p):
    return (1 - p) ** 2                  # how far p is from 1, squared

def cross_entropy(p):
    return -math.log(p)                  # minus the logarithm of p

print("   p       squared   cross-entropy")
for p in (0.9, 0.5, 0.1, 0.01, 0.001):
    print(f"{p:<8}{squared_choice(p):>9.3f}{cross_entropy(p):>12.3f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(squared_choice(0.1) - 0.81) < 1e-9, f"For p = 0.1 the miss is 0.9 and its square is 0.81. Yours is {squared_choice(0.1)!r}. The right answer should have had probability 1, so the miss is 1 - p."
assert cross_entropy(0.5) > 0, "A loss must not be negative here. The log of a number below 1 is negative, so put a minus in front."
assert abs(cross_entropy(0.5) - 1) > 1e-6, "You used a logarithm in base 2, which gives bits. Training code uses math.log, the natural logarithm: 0.693 for p = 0.5."
assert abs(cross_entropy(0.1) - 2.302585) < 1e-5, f"-log(0.1) is 2.303. Yours is {cross_entropy(0.1)!r}."
</script>
<div data-hint>Certainty is <code>p = 1</code>, so the miss is <code>1 - p</code>.</div>
<div data-hint><code>-math.log(p)</code>.</div>
</py-cell>

### Step 4: the loss of a chat reply

Now what a fine-tuning run computes. A language model predicts every token of a chat, the user's words included. But you want it to learn to *answer*, not to write like the user. So only the assistant's tokens are charged. Leaving tokens out this way is called a [[loss mask|loss-mask]].

`CHAT` holds six tokens: three by the user, three by the assistant, each with the made-up probability the model gave to it.

<py-cell id="s4-mask" title="Step 4 · charge only for the reply" uses="loss_desk" needs="s3-choice">
<script type="text/x-python" data-part="starter">
def reply_loss(chat):
    prices = [cross_entropy(p) for token, who, p in chat if ____]      # the assistant's tokens only
    return sum(prices) / ____                                         # how many were charged?

everything = sum(cross_entropy(p) for _, _, p in CHAT) / len(CHAT)
print("all six tokens:  ", round(everything, 3))
print("the reply only:  ", round(reply_loss(CHAT), 3))
</script>
<script type="text/x-python" data-part="solution">
def reply_loss(chat):
    prices = [cross_entropy(p) for token, who, p in chat if who == "assistant"]
    return sum(prices) / len(prices)                                  # how many were charged?

everything = sum(cross_entropy(p) for _, _, p in CHAT) / len(CHAT)
print("all six tokens:  ", round(everything, 3))
print("the reply only:  ", round(reply_loss(CHAT), 3))
</script>
<script type="text/x-python" data-part="check">
_l = reply_loss(CHAT)
assert abs(_l - 0.26824) > 1e-4, "You got 0.268: the right three prices, divided by all six tokens. A longer question would then make the reply look better. Divide by the tokens you charged: len(prices)."
assert abs(_l - 3.8377) > 1e-3, "You kept the user's tokens. The test is who == 'assistant'."
assert abs(_l - 0.53648) < 1e-4, f"The assistant's tokens had p = 0.5, 0.8 and 0.5. Their average price is 0.536. Yours is {_l!r}."
assert abs(reply_loss([("a", "user", 0.1)] * 9 + [("b", "assistant", 0.5)]) - 0.693147) < 1e-5, "Nine user tokens and one assistant token: the loss should be that one token's, 0.693."
</script>
<div data-hint>Each row is <code>(token, who, p)</code>. Keep it when <code>who == "assistant"</code>.</div>
<div data-hint>Divide by <code>len(prices)</code>, not by <code>len(chat)</code>.</div>
</py-cell>

2.187 over everything, 0.536 over the reply. The high number is mostly the user's words, which nobody can predict well and which you did not want to teach.

## Break it

<break-it id="b1">

**Experiment 1: confident, wrong, and stuck.** One example. The model's score for the right answer is −6, which `sigmoid` turns into a probability of 0.0025. We train that one score for 100 steps. Each step measures the [slope](#/l/1-neural-networks/derivatives-by-nudging) of the loss, which is how much it changes when the score is nudged, and moves the score against it. We do it once with each loss.

<predict-q id="b1-p" kind="choice">

After 100 steps with the **squared** loss, what probability does the right answer have?

- Close to 1, like cross-entropy, only a bit slower
- About a half
- <span data-correct>Still under 1%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same start, two losses" uses="loss_desk">
<script type="text/x-python" data-part="starter">
import math

losses = {"cross-entropy": lambda score: -math.log(sigmoid(score)),
          "squared": lambda score: (1 - sigmoid(score)) ** 2}

for name, loss in losses.items():
    score = -6.0
    print(name, " first push:", round(-slope(loss, score), 4))
    for step in range(1, 101):
        score -= slope(loss, score)              # one step downhill
        if step in (10, 100):
            print(f"   after {step:>3} steps: p = {sigmoid(score):.4f}")
</script>
</py-cell>

<div slot="why">

**Under 1%: 0.0048.** Cross-entropy had it at 0.7783 after 10 steps and at 0.9892 after 100. The reason is the first push: 0.9975 against 0.0049, about 200 times weaker.

The squared price has a ceiling, and near a ceiling the curve is flat. A flat curve has a slope near zero, so the model is told "almost nothing to fix here" exactly when it is most wrong. This is called [[saturation|saturated-output]]. The *Deep Learning* book gives it as one reason why cross-entropy "is more popular than mean squared error or mean absolute error" for outputs like this one.

The squared loss is not broken for ever. In this run it passes one half at step 214. A model with millions of examples cannot wait like that for each.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one row in the wrong unit.** The slowest reply was logged in milliseconds by mistake: 60 became 60,000. Nobody noticed. The other four rows are fine.

<predict-q id="b2-p" kind="number" answer="12008" tolerance="10">

What does the model with the **squared** loss now answer for every request?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one bad row" uses="loss_desk" needs="s1-prices">
<script type="text/x-python" data-part="starter">
bad = [9, 10, 10, 11, 60_000]

for loss in (squared, absolute):
    best = min(range(60_001), key=lambda g: mean_loss(loss, g, bad))
    print(f"{loss.__name__:<9} wants {best}")
</script>
</py-cell>

<div slot="why">

**12,008**, the new average. The absolute loss still wants 10. It did not move at all, because the median does not care *how far* the last value is, only that it is above.

So is absolute better? Look at what it ignored before the bug: a customer who really waited a minute. A model trained on it will never warn you about those. The loss cannot tell a typo from a real slow reply. You can. Look at the rows with the highest loss before you change the loss.

</div>
</break-it>

## In real models

- **Language models are trained with cross-entropy, on every next token.** In Karpathy's nanoGPT it is one line: `F.cross_entropy(logits.view(-1, logits.size(-1)), targets.view(-1), ignore_index=-1)`. `logits` are the raw scores. `ignore_index` is your step 4: a target with that value is not charged.
- **Fine-tuning on chats uses the mask.** Hugging Face's TRL library has `assistant_only_loss=True`, so that "loss is computed only on the assistant responses, ignoring user or system messages". For data split into prompt and completion, it charges the completion only by default.
- **An image generator can be trained with squared error.** In Hugging Face's tutorial for a diffusion model, the "objective of the model is to predict the noise added to the image", and the loss is `F.mse_loss(noise_pred, noise)`. A pixel's noise is a number, not a choice.
- **Models that predict an amount**, such as a delivery time or a price, start with squared or absolute error. The average is what you want for a budget. For a promise to a customer you want a percentile, and Go deeper trains one.

<right-now checked="2026-12-26">

**Defaults that decide your loss.** <claim-tag kind="documented"></claim-tag>

| Library | Default |
|---|---|
| PyTorch 2.16 `CrossEntropyLoss` | Wants "unnormalized logits", not probabilities. Skips targets equal to −100. Averages "over non-ignored targets" |
| PyTorch 2.16 `MSELoss` | Averages over all elements |
| TRL 1.20 `SFTConfig` | `assistant_only_loss` is `False`: with plain conversational data you must switch it on |

Sources: [CrossEntropyLoss](https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html) · [MSELoss](https://docs.pytorch.org/docs/2.16/generated/torch.nn.MSELoss.html) · [TRL SFT Trainer](https://huggingface.co/docs/trl/sft_trainer)

</right-now>

### A loss that was right in each part and wrong as a whole

Your step 4 divides by the number of charged tokens. This team's library did that too, and the loss was still wrong. Decide what you would check first, then open the card.

<wild-card id="huggingface-accumulated-loss" ask></wild-card>

**What to do with this as an engineer**

1. Before training, write one sentence: "a mistake of this kind costs this much". Then pick the loss that says it.
2. Print the ten examples with the highest loss. They are your outliers, your wrong labels and your hardest cases.
3. In a fine-tuning job, print which tokens are charged for one example, as text.

## Go deeper

### How it looks in a paper

You have written this already. The symbols add nothing new.

$$\text{MSE} = \frac{1}{n}\sum_{i=1}^{n}(\hat{y}_i - y_i)^2$$

`n` is `len(actuals)`. The big Σ is a `for` loop that adds up. `yᵢ` is the true value of example number `i`, and `ŷᵢ`, "y hat", is the model's guess for it.

$$\text{CE} = -\frac{1}{n}\sum_{i=1}^{n}\log p_i$$

`pᵢ` is the probability given to the right answer of example `i`.

### Why the mean, and why the median

Think of each reply as pulling on the guess. The strength of the pull is the slope of its price.

1. **Squared.** The slope of `miss²` is `2 × miss`. A reply 40 away pulls ten times as hard as one 4 away. The guess rests where the pulls cancel, so where the misses above and below add up to zero. That is the mean. At 20 the misses are −11, −10, −10, −9 and +40.
2. **Absolute.** The slope of the plain miss is +1 or −1, whatever the distance. Every reply pulls equally hard. The guess rests where as many pull up as down. That is the median.

An absolute loss has one drawback for training: its pull does not weaken near the target, so the last steps jump back and forth. [[Huber loss|huber-loss]] joins the two: squared for small misses, straight for large ones. PyTorch's page says this makes it "less sensitive to outliers" than MSE.

### Why cross-entropy keeps pushing

Take one score `s`, turned into `p` by a sigmoid. The [chain rule](#/l/1-neural-networks/derivatives-by-nudging) multiplies two slopes: how the price reacts to `p`, and how `p` reacts to `s`. The second is `p × (1 − p)`, which is tiny when `p` is near 0.

| Loss | Price to `p` | times `p` to `s` | Push on the score |
|---|---|---|---|
| Squared | `2 × (1 − p)` | `p × (1 − p)` | `2 × p × (1 − p)²`, near 0 when `p` is near 0 |
| Cross-entropy | `1 / p` | `p × (1 − p)` | `1 − p`, near 1 when `p` is near 0 |

The `1 / p` of the logarithm cancels the small `p`. What is left is the plain miss, `1 − p`. At `p = 0.0025` the two formulas give 0.0049 and 0.9975, the pushes you measured.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="For cross-entropy the one over p cancels p, and the push that remains is one minus p.">
  <text x="14" y="42" font-size="24">1/p  ×  p (1 - p)  =  1 - p</text>
  <path class="ink no" d="M10 44 L48 24"/><path class="ink no" d="M92 46 L112 24"/>
  <path class="ink hl" d="M226 52 Q262 58 300 51"/>
  <text x="14" y="92" font-size="18">sure and wrong: push near 1</text>
  <text x="14" y="120" font-size="18">sure and right: push near 0</text>
  <text x="256" y="106" font-size="16" class="soft">the push is the miss</text>
</svg>
</figure>

### Where the two losses come from

They are the same idea in two worlds. Both ask: how surprised is the model by what really happened? For a choice, the answer is `-log(p)`. For a number, assume that the truth falls around the guess in a bell curve with a width of 1. The probability of a miss then shrinks like `exp(-miss² / 2)`. Take minus the log: `miss² / 2`, plus a constant. The half and the constant do not change which guess is best, so what remains is squared error.

This also explains the 12,008. In a bell-curve world a miss of 60,000 cannot happen, so the model moves everything to explain it. If your data has rare huge values, you told the model something false.

### Exercise: train for a percentile

You promise delivery times. Being late is worse than being early, so charge more for it. When the truth is above the guess (late), each second costs `q`. When it is below, each second costs `1 - q`. This is the [[pinball loss|pinball-loss]].

<py-cell id="d1-pinball" title="Exercise · a loss that wants the p90" uses="loss_desk">
<script type="text/x-python" data-part="starter">
TIMES = [8, 9, 9, 10, 10, 11, 12, 13, 14, 30, 60]

def pinball(guess, actual, q):
    if actual > guess:                       # we promised too little time
        return ____ * (actual - guess)
    return ____ * (guess - actual)           # we promised too much

def best_promise(times, q):
    return min(range(101), key=lambda g: sum(pinball(g, t, q) for t in times))

for q in (0.5, 0.8, 0.9):
    promise = best_promise(TIMES, q)
    kept = sum(t <= promise for t in TIMES)
    print(f"q = {q}: promise {promise} s, kept for {kept} of {len(TIMES)}")
</script>
<script type="text/x-python" data-part="solution">
TIMES = [8, 9, 9, 10, 10, 11, 12, 13, 14, 30, 60]

def pinball(guess, actual, q):
    if actual > guess:                       # we promised too little time
        return q * (actual - guess)
    return (1 - q) * (guess - actual)        # we promised too much

def best_promise(times, q):
    return min(range(101), key=lambda g: sum(pinball(g, t, q) for t in times))

for q in (0.5, 0.8, 0.9):
    promise = best_promise(TIMES, q)
    kept = sum(t <= promise for t in TIMES)
    print(f"q = {q}: promise {promise} s, kept for {kept} of {len(TIMES)}")
</script>
<script type="text/x-python" data-part="check">
assert abs(pinball(10, 20, 0.9) - 9) < 1e-9, f"Ten seconds late at q = 0.9 should cost 9. Yours is {pinball(10, 20, 0.9)!r}. If you got 1, the two prices are swapped: late costs q."
assert abs(pinball(20, 10, 0.9) - 1) < 1e-9, f"Ten seconds early at q = 0.9 should cost 1. Yours is {pinball(20, 10, 0.9)!r}. Early costs 1 - q for each second."
assert [best_promise(TIMES, q) for q in (0.5, 0.8, 0.9)] == [11, 14, 30], f"The promises should be 11, 14 and 30. Yours are {[best_promise(TIMES, q) for q in (0.5, 0.8, 0.9)]}."
</script>
<div data-hint>With <code>q = 0.9</code>, being late costs 0.9 a second and being early 0.1 a second.</div>
<div data-hint><code>q * (actual - guess)</code> and <code>(1 - q) * (guess - actual)</code>.</div>
</py-cell>

At `q = 0.5` it is the absolute loss again (halved), and it wants the median, 11. At 0.9 it wants 30, a promise kept for 10 of 11 deliveries. You trained a p90 by changing two prices.

### Exercise: a loss that forbids certainty

Cross-entropy is never content: from `p = 0.99` it still pushes towards 1. If some labels are wrong, that trains false certainty. [[Label smoothing|label-smoothing]] takes a share `eps` of the credit and spreads it evenly over all the choices.

<py-cell id="d2-smooth" title="Exercise · label smoothing" uses="loss_desk">
<script type="text/x-python" data-part="starter">
import math

def smooth_loss(probs, right, eps):
    total = 0
    for i, p in enumerate(probs):
        share = ____                         # every choice gets an equal part of eps
        if i == right:
            share += ____                    # the right one also gets the rest
        total -= share * math.log(p)
    return total

grid = [i / 100 for i in range(1, 100)]      # 0.01 ... 0.99
for eps in (0, 0.1):
    best = min(grid, key=lambda p: smooth_loss([p, 1 - p], 0, eps))
    print(f"eps = {eps}: best p = {best}, loss there {smooth_loss([best, 1 - best], 0, eps):.3f}")
print("eps = 0.1 at p = 0.99:", round(smooth_loss([0.99, 0.01], 0, 0.1), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def smooth_loss(probs, right, eps):
    total = 0
    for i, p in enumerate(probs):
        share = eps / len(probs)             # every choice gets an equal part of eps
        if i == right:
            share += 1 - eps                 # the right one also gets the rest
        total -= share * math.log(p)
    return total

grid = [i / 100 for i in range(1, 100)]      # 0.01 ... 0.99
for eps in (0, 0.1):
    best = min(grid, key=lambda p: smooth_loss([p, 1 - p], 0, eps))
    print(f"eps = {eps}: best p = {best}, loss there {smooth_loss([best, 1 - best], 0, eps):.3f}")
print("eps = 0.1 at p = 0.99:", round(smooth_loss([0.99, 0.01], 0, 0.1), 3))
</script>
<script type="text/x-python" data-part="check">
assert abs(smooth_loss([0.5, 0.5], 0, 0) - 0.693147) < 1e-5, f"With eps = 0 this is plain cross-entropy: 0.693 for p = 0.5. Yours is {smooth_loss([0.5, 0.5], 0, 0)!r}. The right choice gets 1 - eps, plus its equal part."
assert abs(smooth_loss([0.25] * 4, 1, 0.2) - 1.386294) < 1e-5, f"The shares must add up to 1, also with four choices. Then four equal probabilities cost -log(0.25) = 1.386. Yours is {smooth_loss([0.25] * 4, 1, 0.2)!r}. The equal part is eps / len(probs)."
assert abs(smooth_loss([0.7, 0.2, 0.1], 0, 0.3) - 0.67654) < 1e-4, f"For probabilities 0.7, 0.2, 0.1 and eps = 0.3 the shares are 0.8, 0.1, 0.1 and the loss is 0.677. Yours is {smooth_loss([0.7, 0.2, 0.1], 0, 0.3)!r}."
</script>
<div data-hint>With two choices and <code>eps = 0.1</code>, each gets 0.05, and the right one gets 0.9 more: 0.95 and 0.05.</div>
<div data-hint><code>eps / len(probs)</code>, then <code>1 - eps</code>.</div>
</py-cell>

The best answer is now 0.95, not certainty, and at 0.99 the loss is higher (0.240 against 0.199). Note that the lowest possible loss is no longer 0. Two runs with different `eps` cannot be compared by their loss. PyTorch has this as `label_smoothing`, with a default of 0.

### Which loss, when

| The model outputs | Start with | Change when |
|---|---|---|
| One of several choices, or the next token | Cross-entropy | Labels are noisy: label smoothing, or fix the labels |
| Several yes/no answers at once | Cross-entropy on each, with a sigmoid | One class is rare: weight it, and then the probabilities no longer match real rates |
| An amount, average wanted | Squared error | Outliers are errors: Huber, or clean the data |
| An amount, typical value wanted | Absolute error | You need smooth steps at the end: Huber |
| An amount, promise wanted | Pinball at your percentile | |

### A loss is not a metric

The loss is what the model can learn from: it must have a slope. Accuracy has none, because nudging a weight rarely flips an answer. The metric is what you care about. They can disagree. A model whose accuracy stays flat while its loss rises is getting more certain about its mistakes. Track both. What the loss on *unseen* data adds is the subject of [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits).

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Loss gets better when prompts get longer | Divided by all tokens instead of the charged ones | Add ten masked tokens to one example. The loss must not change |
| Fine-tuned model writes the user's next message | User tokens were charged | Print the charged tokens as text |
| Loss falls slowly and stops well above 0 | Probabilities passed where raw scores are wanted | Feed one perfect example and read its loss |
| One batch has a huge loss | An outlier, a wrong unit or a wrong label | Sort the examples of that batch by loss |
| MSE is huge and nobody can say if it is bad | It is in squared units | Take the square root: 400.4 becomes 20.0 seconds |
| MSE is fine and wrong at once | Shapes `(n,)` and `(n, 1)` were subtracted, giving `n × n` misses | Assert that guess and truth have the same shape |

### In production

- **Losses compare only within one setup.** Another tokenizer, mask, label smoothing or batch rule gives another number for the same model.
- **Weigh by cost, in the open.** If a missed fraud costs 50 times a false alarm, a weight in the loss says so. Write the number in the config, with the name of who decided it.
- **Alert on the largest loss in a batch, not only on the mean.** One broken row hides in an average of thousands.

### Harder exercises

1. Write `huber(guess, actual, delta)` from the description above and find what it wants for `SECONDS` with `delta` 1, 10 and 100. It should move from near 10 to 20.
2. In experiment 1, start the score at −4. How many steps does the squared loss need to pass one half? (We measured 36, and 5 for cross-entropy.)
3. Give the 60-second reply a weight of 3 in the mean. What does each loss want now?

### Interview questions

**Why cross-entropy and not MSE for classification?**
With a sigmoid or softmax output, the squared price flattens when the model is confidently wrong, so the slope almost disappears. In our example it was 0.0049 against 0.9975. Cross-entropy's slope on the score is the plain miss, `1 − p`, largest when the model is most wrong.

**Your latency model predicts 20 s, and almost every request takes 10. What happened?**
It was trained with squared error on data with a long tail, so it reports the mean. If you want the typical value, use absolute error. If you want a promise, use pinball loss at a percentile. First check that the slow rows are real.

**What does a loss mask do, and what can go wrong?**
It leaves tokens out of the loss, usually everything the assistant did not write. Two bugs: charging the user's tokens, and dividing by all tokens instead of the charged ones.

**Can two models with the same accuracy have different losses?**
Yes. Accuracy asks if the top choice was right. Cross-entropy also asks how much probability it had. One confident mistake can dominate the average.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="Squared: the mean. Absolute: the median">

A model always gives one number. Which number does the squared loss make it give, and which the absolute loss?

<div slot="answer">

Squared error leads to the mean, absolute error to the median. For 9, 10, 10, 11 and 60 that is 20 and 10.

</div>
</recall-q>
<recall-q id="r2">

A model is sure of the wrong answer. Why does the squared loss teach it almost nothing, and cross-entropy a lot?

<div slot="answer">

The squared price has a ceiling of 1, and near it the curve is flat, so the slope is close to zero. `-log(p)` has no ceiling. Its push on the score is `1 − p`, which is close to 1 when the model is sure and wrong.

</div>
</recall-q>
<recall-q id="r3" answer="Only the assistant's tokens, divided by how many of them there are">

You fine-tune on chats. Which tokens go into the loss, and what do you divide by?

<div slot="answer">

Only the tokens the assistant wrote, and you divide by the number of those tokens. Dividing by all tokens makes long questions look like good answers.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="goodfellow-deep-learning-ch6,pytorch-crossentropyloss,trl-sft-trainer,diffusers-basic-training,pytorch-huber-loss"></res-list>
