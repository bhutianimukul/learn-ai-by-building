---
id: 1-neural-networks/logarithms-and-exponents
title: Logarithms and exponents
build: The four functions between a model's raw scores and its loss. You add logs where multiplying gives 0.0, turn scores into probabilities with softmax, take the log of a softmax without overflow, and read the loss of one token.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["probability-distribution-basics", "softmax"]
widget: logarithms-and-exponents
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 4 | https://www.deeplearningbook.org/contents/numerical.html | 2016
  - PyTorch 2.16 documentation, log_softmax | https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.log_softmax.html | opened 2026-12-26
  - PyTorch 2.16 documentation, CrossEntropyLoss | https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html | opened 2026-12-26
  - PyTorch 2.16 documentation, Tensor attributes (number formats) | https://docs.pytorch.org/docs/2.16/tensor_attributes.html | opened 2026-12-26
  - Python documentation, math | https://docs.python.org/3/library/math.html | opened 2026-12-26
  - SciPy documentation, logsumexp | https://docs.scipy.org/doc/scipy/reference/generated/scipy.special.logsumexp.html | opened 2026-12-26
  - OpenAI, Using logprobs (cookbook) | https://developers.openai.com/cookbook/examples/using_logprobs | opened 2026-12-26
  - OpenAI, API reference, chat completions | https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create | opened 2026-12-26
  - Karpathy, A Recipe for Training Neural Networks | https://karpathy.github.io/2019/04/25/recipe/ | 2019-04-25
---

A model hands you raw scores. Training needs one number that says how wrong they are. Between the two stand an exponent and a logarithm, and APIs show you the logarithm directly when they return a "logprob". In this lesson you build that path in four small functions, and break it in the two places where real training code breaks.

No school maths is assumed. An exponent is a loop that multiplies. A logarithm asks how many rounds the loop ran.

### What runs on this page

- **Ten real scores** from TinyStories 3M, the small model used in [Sampling](#/l/0-start/sampling), copied on 25 December 2026. We treat those ten tokens as if they were the whole vocabulary.
- **Made-up numbers**, where round ones are easier to check. The text says so each time.
- **Plain Python.** One helper of ours, `fit`, rounds a number to the 32-bit and 16-bit formats that models use. One optional NumPy cell was not run by us, and says so.

## Predict

A reply has 2,000 tokens. Suppose the model gave each of them a probability of 0.5. The probability of the whole reply is 0.5 multiplied by itself 2,000 times.

<predict-q id="p-zero" kind="choice">

What does this Python loop print?

`p = 1.0` · `for _ in range(2000): p *= 0.5` · `print(p)`

- A very small number, about `8.7e-603`
- <span data-correct>`0.0`</span>
- It stops with an `OverflowError`

<div slot="reveal">

**`0.0`.** The true answer is about 8.7 × 10⁻⁶⁰³, which is not zero. But the smallest positive number a Python float can hold is about 5 × 10⁻³²⁴. After 1,075 halvings the result is rounded to zero, and it stays zero. There is no error and no warning.

This is [[underflow]]: a number too close to zero becomes zero. Now every reply of that length has the same probability, 0.0, and you cannot say which of two is likelier.

</div>
</predict-q>

## Play

Two benches. Three things to try:

1. In the first, set the format to **16-bit** and raise the number of tokens slowly. When does the product become 0? What happens to the sum of logs?
2. In the second, the scores are 2, 1 and 0. Press **Add 100 to every score**. Which of the two routes still gives an answer?
3. Press **Confident and wrong**. The correct token is far behind. Compare the two losses.

<log-bench id="lb"></log-bench>

The player takes the three scores from the second bench through both routes. It stops twice to ask you something.

<flow-player flow="scores-to-loss" input-from="#lb" title="From three scores to one loss"></flow-player>

## The idea

### An exponent multiplies, a logarithm counts

`10 ** 3` is 1 × 10 × 10 × 10 = 1,000. The [[logarithm]] goes back: `log10(1000)` is 3, the number of tens you multiplied. That is all a log is: the answer to "how many times?".

Machine learning uses another base than 10: a number called *e*, about 2.718. `math.exp(x)` is *e* multiplied `x` times, and `math.log(p)` undoes it. In-between and negative values work too.

| `x` | −2 | −1 | 0 | 1 | 2 | 3 |
|---|---|---|---|---|---|---|
| `math.exp(x)` | 0.135 | 0.368 | 1 | 2.718 | 7.389 | 20.086 |

Read the table downwards for `exp` and upwards for `log`. Three facts to take from it:

- `exp` of anything is above 0, even for a negative input.
- One step to the right always multiplies by 2.718.
- The log of a number between 0 and 1 is negative, and the log of 1 is 0. So the log of a probability is never above 0. Close to 0 means likely. Far below 0 means unlikely.

The log of 0 does not exist: no number of steps gets you there. Python raises an error for `math.log(0)`.

### Logs turn multiplying into adding

Multiply 100 by 1,000. You join 2 tens and 3 tens, and get 5 tens. So `log(a × b) = log(a) + log(b)`.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Probabilities multiply: 0.5 times 0.5 times 0.5 shrinks towards zero. Their logs add: minus 0.69 three times makes minus 2.08, an ordinary number.">
  <text x="12" y="36" font-size="20">0.5 × 0.5 × 0.5 = 0.125</text>
  <text x="270" y="36" font-size="16" class="soft">shrinks towards 0</text>
  <path class="ink" d="M90 48 L90 76 M83 66 L90 78 L97 66"/>
  <text x="108" y="70" font-size="16" class="soft">take the log of each</text>
  <text x="12" y="108" font-size="20">−0.69 − 0.69 − 0.69 = −2.08</text>
  <path class="ink hl" d="M10 118 Q130 126 268 117"/>
  <text x="12" y="142" font-size="16" class="soft">2,000 of them: −1386.29. no problem.</text>
</svg>
</figure>

That solves the problem from Predict. Keep the log of each probability and add. For 2,000 tokens the sum is −1386.29, which any float can hold. A [[log probability|log-probability]], or *logprob*, is just that: `math.log(p)`. A likelier text has a higher sum, so you can still compare.

<predict-q id="p-compare" kind="choice">

Text A has a log probability of −12. Text B has −15. Which is likelier, and by how much?

- B, by a factor of 3
- A, by a factor of 3
- <span data-correct>A, by a factor of about 20</span>

<div slot="reveal">

**A, about 20 times.** −12 is higher than −15, and three steps of the log are three multiplications by 2.718: `exp(3)` is 20.1. A *difference* of logs is a *ratio* of probabilities.

</div>
</predict-q>

### Softmax: from scores to probabilities

<catch-up id="softmax">

In this lesson: scores 2, 1, 0 for `cat`, `dog`, `door` become 0.665, 0.245 and 0.090.

</catch-up>

A model's scores, called [[logits]], can be any numbers. `exp` makes each one positive. Dividing by the total makes them add up to 1. That is [[softmax]]. Because of `exp`, one more point of score means 2.718 times the probability. So scores behave like logs: differences matter, absolute size does not.

### The loss of one token

During training the correct next token is known. The loss asks one thing: how much probability did the model give it? It is `-math.log(p)`.

| Probability of the correct token | 1 | 0.9 | 0.5 | 0.1 | 0.01 | 0.001 |
|---|---|---|---|---|---|---|
| Loss, `-math.log(p)` | 0 | 0.105 | 0.693 | 2.303 | 4.605 | 6.908 |

Being right and sure costs nothing. Each time the probability is divided by 10, the loss grows by 2.303. The minus sign only makes it a cost: lower is better.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="The path: scores, then log softmax, then minus the entry of the correct token, which is the loss. Going through a probability of 0 and taking its log is crossed out.">
  <text x="14" y="32" font-size="20">scores</text>
  <path class="ink" d="M40 42 L40 64 M33 54 L40 66 L47 54"/>
  <text x="14" y="90" font-size="20">log softmax</text>
  <path class="ink" d="M40 100 L40 122 M33 112 L40 124 L47 112"/>
  <text x="14" y="148" font-size="20">− the correct one = loss</text>
  <path class="ink hl" d="M12 157 Q110 164 226 156"/>
  <text x="14" y="194" font-size="18">log(softmax(scores))</text>
  <path class="ink no" d="M8 190 L186 182"/>
  <text x="198" y="194" font-size="15" class="soft">log(0)!</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. `STORY` holds nine probabilities that a stand-in model, a table typed by hand, gave to the tokens of one short story in [Run a tiny model](#/l/0-start/run-a-tiny-model).

### Step 1: add logs

<py-cell id="s1-logprob" title="Step 1 · the log probability of a text" uses="log_space">
<script type="text/x-python" data-part="starter">
import math

def log_prob(probs):
    return sum(____ for p in probs)

def product(probs):
    result = 1.0
    for p in probs:
        result *= p
    return result

print("the story:    product", round(product(STORY), 7), "  log", round(log_prob(STORY), 3))
print("back again:   exp of the log =", round(math.exp(log_prob(STORY)), 7))

long_reply = [0.5] * 2000
print("2,000 tokens: product", product(long_reply), "  log", round(log_prob(long_reply), 2))
</script>
<script type="text/x-python" data-part="solution">
import math

def log_prob(probs):
    return sum(math.log(p) for p in probs)

def product(probs):
    result = 1.0
    for p in probs:
        result *= p
    return result

print("the story:    product", round(product(STORY), 7), "  log", round(log_prob(STORY), 3))
print("back again:   exp of the log =", round(math.exp(log_prob(STORY)), 7))

long_reply = [0.5] * 2000
print("2,000 tokens: product", product(long_reply), "  log", round(log_prob(long_reply), 2))
</script>
<script type="text/x-python" data-part="check">
_l = log_prob([0.5, 0.5])
assert abs(_l - 1.0) > 1e-9, "You added the probabilities themselves. Add their logs: math.log(p)."
assert abs(_l + 0.60206) > 1e-4, "That is the log with base 10. Machine learning uses base e: math.log(p)."
assert abs(_l + 2.0) > 1e-9, "That is the log with base 2. Here we use base e: math.log(p)."
assert _l < 0, f"The log of a probability is never above 0, so the sum should be negative. You returned {_l}. Leave the sign as math.log gives it."
assert abs(_l - math.log(0.25)) < 1e-9, f"0.5 × 0.5 = 0.25, and its log is -1.386. You returned {_l}. Add math.log(p) for each p."
</script>
<div data-hint>The log with base <em>e</em> is <code>math.log(p)</code>.</div>
</py-cell>

The story's product is 0.0197568, and its log is −3.924. `exp` of the log gives the product back, so nothing was lost. For the long reply the product is 0.0 and the log is −1386.29.

### Step 2: softmax

The scores are real: `LOGITS`, for the ten tokens in `TOKENS`.

<py-cell id="s2-softmax" title="Step 2 · scores to probabilities" uses="little_logits,log_space">
<script type="text/x-python" data-part="starter">
import math

def softmax(scores):
    exps = [____ for s in scores]      # make every score positive
    total = sum(exps)
    return [____ for e in exps]        # make them add up to 1

print([round(p, 3) for p in softmax([2, 1, 0])])
for token, p in zip(TOKENS, softmax(LOGITS)):
    print(f"{token:7} {p:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]      # make every score positive
    total = sum(exps)
    return [e / total for e in exps]          # make them add up to 1

print([round(p, 3) for p in softmax([2, 1, 0])])
for token, p in zip(TOKENS, softmax(LOGITS)):
    print(f"{token:7} {p:.3f}")
</script>
<script type="text/x-python" data-part="check">
_p = softmax([2, 1, 0])
assert abs(_p[0] - 2 / 3) > 1e-9, "You divided the scores by their total. That fails as soon as a score is negative. Take math.exp(s) of each score first."
assert abs(sum(_p) - 1) < 1e-9, f"The result must add up to 1. Yours adds up to {sum(_p)}. Divide each e by total."
assert abs(_p[0] - 0.665241) < 1e-5, f"softmax([2, 1, 0]) should start with 0.665. You returned {_p[0]:.3f}. Use math.exp(s), then e / total."
assert all(_x > 0 for _x in softmax([-3, 0.5])), "Negative scores must still give positive probabilities: math.exp(s)."
</script>
<div data-hint><code>math.exp(s)</code> is positive for every score.</div>
<div data-hint>Then divide by the total: <code>e / total</code>.</div>
</py-cell>

`girl` has a score of 18.92 and gets 0.697. `boy` has 17.80 and gets 0.227. A gap of 1.12 points became a factor of about 3, because `exp(1.12)` is 3.06.

### Step 3: the log of a softmax, safely

This version is safe for scores of any size. It rests on two facts you have seen. Only gaps matter, so subtract the biggest score from all of them. And the log of a division is a subtraction: `log(e / total)` is `log(e) - log(total)`. Since `e` was made by `exp`, its log is simply the shifted score.

<py-cell id="s3-logsoftmax" title="Step 3 · log_softmax" uses="log_space">
<script type="text/x-python" data-part="starter">
import math

def log_softmax(scores):
    biggest = max(scores)
    shifted = [____ for s in scores]                  # now the biggest is 0
    log_total = math.log(sum(math.exp(s) for s in shifted))
    return [____ for s in shifted]                    # log(e / total), without dividing

print([round(x, 3) for x in log_softmax([2, 1, 0])])
print([round(x, 3) for x in log_softmax([1000, 999, 998])])
print([round(math.exp(x), 3) for x in log_softmax([1000, 999, 998])])
</script>
<script type="text/x-python" data-part="solution">
import math

def log_softmax(scores):
    biggest = max(scores)
    shifted = [s - biggest for s in scores]           # now the biggest is 0
    log_total = math.log(sum(math.exp(s) for s in shifted))
    return [s - log_total for s in shifted]           # log(e / total), without dividing

print([round(x, 3) for x in log_softmax([2, 1, 0])])
print([round(x, 3) for x in log_softmax([1000, 999, 998])])
print([round(math.exp(x), 3) for x in log_softmax([1000, 999, 998])])
</script>
<script type="text/x-python" data-part="check">
try:
    _big = log_softmax([1000, 999, 998])
except OverflowError:
    raise AssertionError("exp still gets a huge number. Subtract the biggest score from each one: s - biggest.")
_small = log_softmax([2, 1, 0])
assert abs(_small[0] - 0.665241) > 1e-5, "That is a probability, not its log. Do not divide or take exp: subtract log_total from each shifted score."
assert max(_small) <= 0, f"A log probability is never above 0. You returned {_small}. Subtract: s - log_total."
assert abs(_small[0] + 0.407606) < 1e-5, f"The first value for [2, 1, 0] should be -0.408, which is log(0.665). You returned {_small[0]:.3f}. Return s - log_total for each shifted score."
assert abs(_big[0] + 0.407606) < 1e-5, f"[1000, 999, 998] has the same gaps as [2, 1, 0], so it must give the same answer. You returned {_big[0]}. The shift is s - biggest."
</script>
<div data-hint>After the shift the biggest score is 0: <code>s - biggest</code>. <code>OverflowError</code> means that <code>exp</code> still gets the big scores.</div>
<div data-hint>The log of a division is a subtraction: <code>s - log_total</code>.</div>
</py-cell>

### Step 4: the loss

<py-cell id="s4-loss" title="Step 4 · the loss of one token" uses="little_logits,log_space" needs="s3-logsoftmax">
<script type="text/x-python" data-part="starter">
def loss(scores, correct):
    """How surprised is the model by token number `correct`?"""
    return ____

for token in ["girl", "boy", "fish"]:
    print(f"if the next token was {token!r:7} the loss is {loss(LOGITS, TOKENS.index(token)):.3f}")

print("no idea, 10 tokens:", round(loss([0.0] * 10, 0), 3))
</script>
<script type="text/x-python" data-part="solution">
def loss(scores, correct):
    """How surprised is the model by token number `correct`?"""
    return -log_softmax(scores)[correct]

for token in ["girl", "boy", "fish"]:
    print(f"if the next token was {token!r:7} the loss is {loss(LOGITS, TOKENS.index(token)):.3f}")

print("no idea, 10 tokens:", round(loss([0.0] * 10, 0), 3))
</script>
<script type="text/x-python" data-part="check">
_l = loss([2, 1, 0], 2)
assert isinstance(_l, (int, float)), "The loss is one number. Take the entry of the correct token: log_softmax(scores)[correct]."
assert _l > 0, f"A loss should not be negative. You returned {_l:.3f}. Put a minus sign in front of the log probability."
assert abs(_l - 0.407606) > 1e-5, "That is the loss of the most likely token. Use the correct one: log_softmax(scores)[correct]."
assert abs(_l - 2.407606) < 1e-5, f"For scores [2, 1, 0] and correct token 2, p is 0.090 and the loss is 2.408. You returned {_l}. Return -log_softmax(scores)[correct]."
</script>
<div data-hint>Take one entry of <code>log_softmax(scores)</code>, and flip its sign. A <code>TypeError</code> about a list means you returned all the entries: pick one with <code>[correct]</code>.</div>
</py-cell>

If the text went on with `girl`, the loss is 0.361. With `boy` it is 1.481, with `fish` 5.681. The scores are the same in all three. Only the correct token changed.

The last line is worth remembering. With equal scores, a model that knows nothing about 10 tokens has a loss of `log(10)` = 2.303.

## Break it

<break-it id="b1">

**Experiment 1: big scores in a small format.** Take the softmax from step 2, without the shift. Give it the scores 100, 99, 98. The gaps are the same as in 2, 1, 0. Run it in 64 bits, which plain Python uses, and in 32 bits, which is common for models.

<predict-q id="b1-p" kind="choice">

What does the 32-bit version return?

- `0.665, 0.245, 0.09`, since only gaps matter
- `1, 0, 0`, since the first score is the biggest
- <span data-correct>Three times `nan`, "not a number"</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · where exp runs out" uses="log_space">
<script type="text/x-python" data-part="starter">
scores = [100, 99, 98]
for bits in (64, 32, 16):
    r = two_routes(scores, 0, bits)
    print(f"{bits}-bit  exp of the first score: {r['plain_exps'][0]:.3g}")
    print("        plain softmax:  ", [round(p, 3) for p in r["plain_probs"]])
    print("        shifted softmax:", [round(p, 3) for p in r["probs"]])

print()
for bits in (64, 32, 16):
    first = next(s for s in range(1, 1000) if exp_in(s, bits) == float("inf"))
    print(f"{bits}-bit: exp of {first} is already too large")
</script>
</py-cell>

<div slot="why">

**Three times `nan`.** `exp(100)` is about 2.7 × 10⁴³. A 32-bit float ends near 3.4 × 10³⁸, so the result becomes `inf`, infinity. This is [[overflow|numeric-overflow]]. `inf ÷ inf` has no answer, so you get `nan`. In 64 bits the same scores are fine.

Whole scores that overflow start at 710 in 64 bits, at 89 in 32 bits and at 12 in 16 bits. So this code passes your tests in plain Python and fails when the model moves to a smaller format. After the shift, the largest input to `exp` is always 0, and all three formats agree to three decimals.

Our helper copies what array libraries usually do: return `inf` and carry on. Plain `math.exp(1000)` raises an `OverflowError` instead. The quiet version is worse, because one `nan` spreads into everything computed from it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the log of a probability that became 0.** The shift cured overflow. Now the model is confident and wrong: the scores are 0, 800, 0, and the correct token is the first one. We use the safe softmax, then take the log of the result.

<predict-q id="b2-p" kind="number" answer="800" tolerance="1">

The correct token is 800 points behind. What *should* its loss be?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · softmax then log, or log_softmax" uses="log_space">
<script type="text/x-python" data-part="starter">
import math

scores, correct = [0, 800, 0], 0

p = softmax(scores)[correct]                 # the shifted, safe version
print("probability of the correct token:", p)
try:
    print("loss, two steps:", -math.log(p))
except ValueError as error:
    print("loss, two steps: ValueError,", error)
print("loss, one step: ", -log_softmax(scores)[correct])

print()
for gap in (10, 20, 110):
    probs = [exp_in(-gap, bits) for bits in (32, 16)]
    print(f"{gap} points behind: p in 32 bits {probs[0]:.2g}, in 16 bits {probs[1]:.2g}, true loss about {gap}")
</script>
</py-cell>

<div slot="why">

**800.** `log_softmax` never makes the probability, so it has nothing to lose. The two-step version makes `exp(-800)`, which is 0.0 in a Python float, and the log of 0 does not exist. NumPy-style code would return infinity.

A gap of 800 is extreme, but the edge is much closer in small formats. In 16 bits a token 20 points behind already has a probability of exactly 0. And this is the worst moment to fail: the model is badly wrong, so this example has the most to teach, and its loss is `inf`.

The fix is a rule: **from scores to loss in one function**. Do not pass probabilities to code that will take their log.

</div>
</break-it>

## In real models

- **Libraries give you the safe path.** PyTorch's page on `log_softmax` says that doing the softmax and the log separately "is slower and numerically unstable". Its `CrossEntropyLoss` wants "the unnormalized logits for each class", which are your raw scores, and does both steps inside.
- **APIs that show probabilities show their logs.** OpenAI's cookbook puts it this way: "a logprob is log(p)", and 0.0 "corresponds to 100% probability". To read −0.36 as a percentage, take `exp`: about 70%. Which vendors return them is listed in [Run a tiny model](#/l/0-start/run-a-tiny-model).
- **The first loss of a new model can be predicted.** Before training, a model should have no favourite, so its loss should be near `log(vocabulary size)`. For the 50,257 tokens of TinyStories 3M that is 10.82. Karpathy's training recipe lists this as a check: "verify loss @ init". A first loss of 30 means a bug before the first step.
- **A training loss is an average of your step 4** over all tokens of a batch. Why this number is called cross-entropy, and what it measures, is the subject of [Entropy and cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy). [Loss](#/l/1-neural-networks/loss-functions) compares it with other losses.

**What to do with this as an engineer**

1. Search your code for `log(softmax(` and for loss functions fed with probabilities. Both are the bug from experiment 2.
2. Compare, sum and store log probabilities. Convert to a percentage only for people.
3. When a loss turns `nan` or `inf`, print the largest and smallest score of that batch first.

## Go deeper

### Why the log rule holds

Start from counting. `exp(a) × exp(b)` multiplies by *e* `a` times, and then `b` more times. That is `a + b` times: `exp(a) × exp(b) = exp(a + b)`.

Now name the results: `x = exp(a)` and `y = exp(b)`. Then `a = log(x)` and `b = log(y)`. Take the log of both sides: `log(x × y) = a + b = log(x) + log(y)`.

Two more rules follow:

- `log(x / y) = log(x) - log(y)`, because dividing takes multiplications away. Step 3 used this.
- `log(x ** n) = n × log(x)`, because a power is the same multiplication `n` times. So 2,000 tokens at 0.5 give 2,000 × (−0.693) = −1,386.

There is no rule for `log(x + y)`. That gap needs its own function, below.

### Why e, and what the base changes

Changing the base only rescales. `log2(p)` is `log(p) / 0.693` for every `p`. So the base never changes which text is likelier. With base 2 the unit is called a bit, with base *e* a *nat*. A probability of 0.5 costs 1 bit or 0.693 nats. Base *e* is the habit in machine learning because the slopes used in training come out without an extra constant. If your loss differs from a paper's by a factor of 0.693 or 1.44, look for the base.

### Why the shift changes nothing

Subtract the same number `m` from every score. Each `exp(s)` becomes `exp(s - m) = exp(s) / exp(m)`. Every term is divided by the same `exp(m)`, so the total is too, and it cancels in the division. Any `m` gives the same probabilities on paper. The biggest score is the safe choice: every input to `exp` is then 0 or below, so nothing overflows, and one term is exactly 1, so the total cannot be 0.

The Deep Learning book gives this fix in chapter 4, and then warns of what you saw in experiment 2: a softmax followed by a log can "erroneously obtain −∞". It asks for a separate, stable log softmax function.

### Three formats, three edges

| Format | Largest number | Smallest above 0 | 0.5 multiplied by itself reaches 0 after |
|---|---|---|---|
| 64-bit | 1.8 × 10³⁰⁸ | 4.9 × 10⁻³²⁴ | 1,075 steps |
| 32-bit | 3.4 × 10³⁸ | 1.4 × 10⁻⁴⁵ | 150 steps |
| 16-bit | 65,504 | 6.0 × 10⁻⁸ | 25 steps |

"16-bit" on this page means the float16 format. PyTorch lists a second one, bfloat16, which spends its bits differently: 8 of them on the exponent, as 32-bit floats do. So its range is about that of 32 bits, and it is less precise. Ask which of the two you have before you use this table.

The logs of all these numbers are small: between −745 and 710, even for 64 bits. That is why log space is comfortable. The trade is precision: a log near −1,386 has fewer digits left for the part after the point. In 16 bits the steps between neighbouring numbers near 1,386 are a whole 1.0, so a long sum is kept in a wider format.

### Exercise: add probabilities when you hold logs

A yes/no classifier can say yes in several ways: `Yes`, ` yes` and `yes` are different tokens. The probability of "yes" is their sum. An API gives you logs, and adding logs would multiply. So you go back with `exp`, add, and take the log again, with the same shift as before. The function is known as [[logsumexp]], and SciPy and PyTorch both have one.

<py-cell id="d1-logsumexp" title="Exercise · logsumexp" uses="log_space">
<script type="text/x-python" data-part="starter">
import math

def logsumexp(logs):
    biggest = max(logs)
    return ____ + math.log(sum(____ for x in logs))

yes = [math.log(0.4), math.log(0.3), math.log(0.1)]          # made-up values for three spellings
print("P(yes) =", round(math.exp(logsumexp(yes)), 3))
print("two texts of log -1000 each:", round(logsumexp([-1000, -1000]), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def logsumexp(logs):
    biggest = max(logs)
    return biggest + math.log(sum(math.exp(x - biggest) for x in logs))

yes = [math.log(0.4), math.log(0.3), math.log(0.1)]          # made-up values for three spellings
print("P(yes) =", round(math.exp(logsumexp(yes)), 3))
print("two texts of log -1000 each:", round(logsumexp([-1000, -1000]), 3))
</script>
<script type="text/x-python" data-part="check">
try:
    _far = logsumexp([-1000, -1000])
except ValueError:
    raise AssertionError("exp(-1000) became 0, and log(0) does not exist. Shift inside exp: math.exp(x - biggest).")
_near = logsumexp([math.log(0.4), math.log(0.3), math.log(0.1)])
assert abs(_near - math.log(2)) > 1e-9, "The shift was not undone. You divided everything by exp(biggest), so add biggest back in front."
assert abs(_near - math.log(0.8)) < 1e-9, f"0.4 + 0.3 + 0.1 = 0.8, and its log is -0.223. You returned {_near}. Shift inside exp, then add biggest back."
assert abs(_far + 999.306853) < 1e-5, f"Two equal texts together are twice as likely as one: -1000 + log(2) = -999.307. You returned {_far}."
</script>
<div data-hint>Inside: <code>math.exp(x - biggest)</code>, as in step 3. A <code>ValueError</code> means every <code>exp</code> became 0, so the shift is missing.</div>
<div data-hint>The shift divided everything by <code>exp(biggest)</code>. In log space, undo it by adding <code>biggest</code>.</div>
</py-cell>

Look at your step 3 again: `log_softmax(scores)` is `score - logsumexp(scores)`. One function contains the other.

### Exercise: compare texts of different lengths

Every extra token has a log probability of 0 or less, so a longer text almost always has a lower sum. If you rank candidate replies by the sum, short ones win. The usual repair is the average per token.

Turn that average back with `exp` and flip the sign, and you have [[perplexity]]: `exp(-average)`. It reads as "as unsure as choosing between this many equally likely tokens". A perplexity of 1 is certain.

There is one trap in real data. OpenAI's API reference says that a token outside the top 20 may get the value `-9999.0`, which only signals "very unlikely". It is a placeholder, not a measurement, and one of them ruins an average. Return `None` when you see one.

<py-cell id="d2-perplexity" title="Exercise · perplexity, and the placeholder" uses="log_space">
<script type="text/x-python" data-part="starter">
import math

def perplexity(logs):
    if ____:                                  # a placeholder is in the list
        return None
    average = ____
    return math.exp(-average)

short = [math.log(0.5), math.log(0.4)]        # made-up candidates
long = [math.log(0.8)] * 8
for name, logs in [("short", short), ("long", long)]:
    print(f"{name:5} sum {sum(logs):.3f}   perplexity {perplexity(logs):.3f}")
print("with a placeholder:", perplexity(long + [-9999.0]))
</script>
<script type="text/x-python" data-part="solution">
import math

def perplexity(logs):
    if any(x <= -9999 for x in logs):         # a placeholder is in the list
        return None
    average = sum(logs) / len(logs)
    return math.exp(-average)

short = [math.log(0.5), math.log(0.4)]        # made-up candidates
long = [math.log(0.8)] * 8
for name, logs in [("short", short), ("long", long)]:
    print(f"{name:5} sum {sum(logs):.3f}   perplexity {perplexity(logs):.3f}")
print("with a placeholder:", perplexity(long + [-9999.0]))
</script>
<script type="text/x-python" data-part="check">
_q = perplexity([math.log(0.25)] * 4)
assert _q is not None, "This list holds no placeholder, so it should get a number. Test for -9999 only."
assert abs(_q - 256) > 1e-6, "You used the sum, not the average. Divide by len(logs)."
assert abs(_q - 4) < 1e-9, f"Four tokens at 0.25 are like choosing between 4 options each time, so the perplexity is 4. You returned {_q}. The average is sum(logs) / len(logs)."
assert perplexity([math.log(0.8), -9999.0, math.log(0.8)]) is None, "A list with -9999.0 anywhere in it should return None. Look at every entry: any(x <= -9999 for x in logs)."
assert perplexity([-800.0, -1.0]) is not None, "-800 is a real, very small value. Only -9999 is the placeholder."
</script>
<div data-hint>Look at every entry: <code>any(x &lt;= -9999 for x in logs)</code>. An <code>OverflowError</code> means a placeholder got through to <code>exp</code>.</div>
<div data-hint>The average is <code>sum(logs) / len(logs)</code>.</div>
</py-cell>

The two scores disagree. The short text has the higher sum, −1.609 against −1.785, so it is likelier as a whole. The long one is surer per token: perplexity 1.250 against 2.236. Neither is "the right one". Use the sum when the candidates compete for the same slot, such as the labels of a classifier. Use the average to compare how predictable texts are.

### The same thing in NumPy

We did not run this cell: the machine this page was written on has no NumPy. From how floats work we expect `nan` on the first line, perhaps with a warning, and three ordinary probabilities on the second. Run it and see.

<py-cell id="d3-numpy" title="Optional · overflow in an array" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

scores = np.array([100, 99, 98], dtype=np.float32)
exps = np.exp(scores)
print("plain:  ", exps / exps.sum())

shifted = np.exp(scores - scores.max())
print("shifted:", shifted / shifted.sum())
</script>
</py-cell>

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Loss becomes `nan` after moving to a smaller format | `exp` of a large score without the shift | Print the largest score. In whole scores, plain `exp` overflows from 89 in 32 bits and from 12 in 16 bits |
| Loss is `inf` on a few examples | A log of a probability that became 0 | Search for a log after a softmax |
| Training runs, but the loss falls slowly and never gets near 0 | Softmax applied twice: probabilities passed to a loss that wants scores | Compute the loss of one hand-made example, and compare with step 4 |
| The loss is right except for a factor of 0.693 or 1.44 | Base 2 against base *e* | Check the value for `p = 0.5` |
| Short answers always win a ranking | Sums compared across lengths | Compare the average per token too |
| One reply has an absurd average of −500 | A −9999.0 placeholder was averaged in | Count values at or below −9999 |

The third one deserves a number. Give your `loss` the *probabilities* `[1, 0, 0]` of a perfect answer in place of scores. It returns 0.551, not 0, because the biggest possible gap is now 1 point. Try it.

A tempting patch is `log(p + 1e-9)`. It removes the `inf`, and it puts a ceiling on the loss: no example can cost more than 20.7. Two examples at gaps of 50 and 800 then look equally wrong. Compute from the scores instead.

### In production

- **Store log probabilities as they arrive.** Rounding them to a percentage turns 0.99999 and 0.996 into the same "100%".
- **Set thresholds in one unit and write it down.** A threshold of −0.1 is a probability of about 0.905. A reviewer will read it as −10%.
- **A high logprob means expected text, not true text.** Before you gate on it, measure on your own labelled cases how often answers above the threshold are right.
- **Alert on `nan` at the first batch where it appears.** Later batches only repeat it, since the damaged weights stay.

### Harder exercises

1. Write `sigmoid(x) = 1 / (1 + exp(-x))` so that it works for x = −1000 and x = 1000. Hint: for negative x, multiply top and bottom by `exp(x)`. Then show that `softmax([x, 0])[0]` gives the same number.
2. Add a temperature `T` to `log_softmax`. Does dividing by `T` before or after the shift matter? Prove it on paper, then check with T = 0.02.
3. In 16-bit precision, add −0.693 two thousand times with `fit` after every step. Compare with −1386.29, and explain the difference with the table of formats.

### Interview questions

**Why do we work with log probabilities instead of probabilities?**
A product of many probabilities underflows to 0. In logs the product becomes a sum of ordinary numbers. Order is preserved, so comparisons still work, and a difference of logs is a ratio.

**Implement softmax. What can go wrong?**
Take `exp` of each score and divide by the total. Large scores overflow and give `nan`. Subtract the maximum first, which changes nothing in the result. If a log follows, use log softmax in one step.

**Your training loss starts at 30 with a vocabulary of 50,257. Is that fine?**
No. A model with no preference should start near log(50,257), about 10.8. A much higher value means it starts out confident and wrong, or the loss is computed on the wrong thing.

**An API returns a logprob of −2.3. What does it mean?**
The model gave that token a probability of about 0.1, because exp(−2.3) is 0.1. It says how expected the token was, not whether the statement is correct.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why does multiplying 2,000 probabilities fail, and what do you do instead?

<div slot="answer">

The product gets smaller than the smallest number a float can hold and becomes 0.0. Add the logs instead: the log of a product is the sum of the logs.

</div>
</recall-q>
<recall-q id="r2" answer="Subtract the biggest score from every score">

Softmax returns `nan` for the scores 100, 99, 98 in 32 bits. Why, and what is the fix?

<div slot="answer">

`exp(100)` is too large for 32 bits and becomes infinity, and infinity divided by infinity is `nan`. Subtract the biggest score from every score first. Only gaps matter, so the probabilities stay the same.

</div>
</recall-q>
<recall-q id="r3" answer="0.693">

A model gave the correct token a probability of 0.5. What is the loss, and how should code get from the scores to it?

<div slot="answer">

−log(0.5) = 0.693. Go from the scores to the log probability in one function, `log_softmax`, take the entry of the correct token and flip the sign. Never take the log of a finished softmax.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="goodfellow-dl-numerical,3b1b-logarithm-fundamentals,pytorch-log-softmax,openai-logprobs-cookbook,karpathy-training-recipe,scipy-logsumexp"></res-list>
