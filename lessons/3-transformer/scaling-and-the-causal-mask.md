---
id: 3-transformer/scaling-and-the-causal-mask
title: Scaling by √d and the causal mask
build: The complete attention formula. Then you take out the division, and a head stops learning. You take out the mask, and a head learns to predict coin flips.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "softmax", "slope-by-nudging"]
widget: scaling-and-the-causal-mask
sources:
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - PyTorch 2.16, scaled_dot_product_attention | https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.scaled_dot_product_attention.html | opened 2026-12-26
  - PyTorch 2.16, MultiheadAttention | https://docs.pytorch.org/docs/2.16/generated/torch.nn.MultiheadAttention.html | opened 2026-12-26
---

Your head from [the last lesson](#/l/3-transformer/self-attention) works. Two small pieces around it look like details: a division by √d, which we left out, and the mask, which we simply took over.

Both are one line of code. Without either of them nothing crashes, and that is the problem. Without the division a wide head may never learn. Without the mask it learns to cheat.

Here you remove each one and watch.

### What runs on this page

- **Random numbers and tiny training runs, all computed on your page.** The seeds are fixed, so you should see the numbers of the text. The author ran every cell in terminal Python, not in the browser.
- **The four words and their matrices are the invented ones from the last two lessons.** No language model runs.

## Predict

A query and a key have 64 numbers each. Every number is +1 or −1, decided by a coin. The score is their [dot product](#/l/1-neural-networks/vectors-and-dot-products): 64 products, each +1 or −1, added up.

<predict-q id="p-size" kind="choice">

How far from 0 is such a score, typically?

- About 1. Plus and minus cancel
- <span data-correct>About 8</span>
- About 32
- About 64

<div slot="reveal">

**About 8, the square root of 64.** Plus and minus cancel, but not completely. Think of 64 steps, each left or right by a coin. You do not end where you started, and you do not end 64 steps away.

With 4 numbers the typical size is 2. With 1,024 numbers it is 32. So a longer query gives larger scores, although the words did not become more similar.

</div>
</predict-q>

## Play

Here every word has a random query and a random key, as in a model before training. You choose how many numbers they have.

1. Switch **Divide by √d** off. Then go from 4 to 1,024 numbers. What happens to the largest share?
2. Switch it on again and repeat. What stays the same now?
3. Switch **Hide the future** off and press **the**. Whom can the first word see?

<scale-board id="sboard"></scale-board>

The player follows your word and your two switches.

<flow-player flow="scale-then-hide" input-from="#sboard" title="From raw scores to shares"></flow-player>

## The idea

### Large scores make softmax choose one winner

Softmax looks at *differences* between scores. Take the row of `slept`, 0, 0, 3, 1. The cat gets 0.81. Multiply all four by 8, which is √64, and you have 0, 0, 24, 8. Now the cat gets 0.9999999.

That is not an average any more. It is a choice. And before training, the choice is random: the winner is whichever key happens to fit.

### A decided softmax does not learn

Training moves a number by its [slope](#/l/1-neural-networks/derivatives-by-nudging): nudge the score a little, see how the share moves. For the share of a word with respect to its own score there is a short rule:

```
slope = share × (1 − share)

share 0.81       →  0.81 × 0.19  =  0.154
share 0.9999999  →  about 0.0000001
share 0.0000001  →  about 0.0000001
```

So a share near 1 and a share near 0 both hardly move. If the winner is wrong, training gets almost no signal that would change it. This is called [[saturation|saturated-output]].

The cure is to divide by what makes the scores large: **divide each score by √d**, where d is the number of numbers in a key. The typical size is then about 1, for every d.

<predict-q id="i-div" kind="number" answer="0.71" tolerance="0.011">

In our small head a key has 2 numbers, and √2 is 1.41. The scores 3 and 1 become 2.12 and … ? Two decimals.

<div slot="reveal">

**0.71.** The row 0, 0, 3, 1 becomes 0, 0, 2.12, 0.71. `cat` now gets 0.67 instead of 0.81. The order is the same, the decision is softer.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 196" role="img" aria-label="A key with d numbers gives scores of the size root d. Large scores make one winner, and the slope is zero. Divide by root d and the size is one.">
  <text x="14" y="38" font-size="20">d numbers  →  scores of size √d</text>
  <text x="14" y="78" font-size="20">large scores  →  one winner</text>
  <text x="14" y="118" font-size="20">one winner  →  slope ≈ 0, no learning</text>
  <path class="ink no" d="M150 113 L334 107"/>
  <text x="14" y="164" font-size="21">so: score / √d</text>
  <path class="ink hl" d="M12 174 Q80 181 142 172"/>
  <text x="168" y="164" font-size="17" class="soft">size 1 again, for any d</text>
</svg>
</figure>

### The mask, once more

You know the [[mask|attention-mask]]: a later word gets the score −∞, so its share is 0. A mask that hides the future is called a [[causal mask|causal-mask]], because a cause cannot lie after its effect.

It is there because of *how* a GPT trains. It reads a whole text at once, and every position guesses its next word at the same time. The answer for position 1 stands at position 2, in the same table. The mask is what keeps the answer out of sight.

## Code along

Four steps. Loaded: `new_rng`, `random_matrix(rows, columns, rng)`, `dot`, `softmax` and the head of the last lesson.

### Step 1: measure the size

To get a typical distance from 0, square each score, take the average, then the root. (The plain average would be near 0, because plus and minus cancel.)

<py-cell id="s1-size" title="Step 1 · how large is a score?" uses="attention">
<script type="text/x-python" data-part="starter">
import math

def typical_size(d, tries=200):
    """The typical distance from 0 of a score between two random vectors with d numbers."""
    rng, total = new_rng(1), 0
    for _ in range(tries):
        q, k = random_matrix(2, d, rng)
        total += ____                          # the square of the score
    return math.sqrt(total / tries)

for d in (4, 64, 1024):
    print(f"d = {d:4}: typical size {typical_size(d):4.1f}   square root of d {math.sqrt(d):4.1f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def typical_size(d, tries=200):
    """The typical distance from 0 of a score between two random vectors with d numbers."""
    rng, total = new_rng(1), 0
    for _ in range(tries):
        q, k = random_matrix(2, d, rng)
        total += dot(q, k) ** 2                # the square of the score
    return math.sqrt(total / tries)

for d in (4, 64, 1024):
    print(f"d = {d:4}: typical size {typical_size(d):4.1f}   square root of d {math.sqrt(d):4.1f}")
</script>
<script type="text/x-python" data-part="check">
_s = typical_size(64)
assert _s < 20, f"typical_size(64) is {_s:.1f}, far too large. Multiply q with k, not q with itself."
assert _s > 5, f"typical_size(64) is {_s:.1f}, far too small. Did you forget the square? Without it plus and minus cancel."
assert abs(_s - 7.67) < 0.01, f"typical_size(64) should be 7.7. Yours is {_s:.2f}. Add dot(q, k) ** 2."
</script>
<div data-hint>The score is <code>dot(q, k)</code>.</div>
<div data-hint><code>dot(q, k) ** 2</code></div>
</py-cell>

2.1, 7.7 and 31.8, close to 2, 8 and 32. They are not exact because we drew only 200 pairs.

### Step 2: what softmax makes of it

One random query looks at ten random keys. No key deserves to win. How large is the largest share?

<py-cell id="s2-share" title="Step 2 · the largest of ten shares" uses="attention">
<script type="text/x-python" data-part="starter">
import math

def largest_share(d, divide, rows=100, words=10):
    """The largest of ten shares, averaged over 100 random rows."""
    rng, total = new_rng(1), 0
    for _ in range(rows):
        q, *keys = random_matrix(1 + words, d, rng)
        scores = [dot(q, k) for k in keys]
        if divide:
            scores = [____ for s in scores]
        total += max(softmax(scores))
    return total / rows

for d in (4, 64, 256):
    print(f"d = {d:3}: as it is {largest_share(d, False):.2f}   divided {largest_share(d, True):.2f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def largest_share(d, divide, rows=100, words=10):
    """The largest of ten shares, averaged over 100 random rows."""
    rng, total = new_rng(1), 0
    for _ in range(rows):
        q, *keys = random_matrix(1 + words, d, rng)
        scores = [dot(q, k) for k in keys]
        if divide:
            scores = [s / math.sqrt(d) for s in scores]
        total += max(softmax(scores))
    return total / rows

for d in (4, 64, 256):
    print(f"d = {d:3}: as it is {largest_share(d, False):.2f}   divided {largest_share(d, True):.2f}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = largest_share(4, True), largest_share(256, True)
assert _b > 0.15, f"With d = 256 the largest share is {_b:.2f}: nearly a plain average. You divided by too much. Use the square root of d, not d."
assert abs(_a - _b) < 0.05, f"The largest share still depends on d: {_a:.2f} for 4 and {_b:.2f} for 256. Divide each score by math.sqrt(d)."
assert abs(_b - 0.32) < 0.01, f"Expected 0.32 for d = 256. Yours is {_b:.2f}."
</script>
<div data-hint>Divide the score by the typical size from step 1.</div>
<div data-hint><code>s / math.sqrt(d)</code></div>
</py-cell>

Without the division, one of ten random words gets 0.94 of the attention at d = 256. With it, the largest share stays at 0.32, however long the vectors are.

### Step 3: the slope

Now measure what is left for training. Nudge one score and see how its share moves.

<py-cell id="s3-slope" title="Step 3 · does the share still move?" uses="attention">
<script type="text/x-python" data-part="starter">
def slope(scores, j, eps=1e-4):
    """How fast share j moves when score j moves."""
    up = list(scores)
    up[j] += eps
    return ____

for scores in ([0, 0, 3, 1], [0, 0, 24, 8]):
    share = softmax(scores)[2]
    print(scores, f" cat's share {share:.7f}  slope {slope(scores, 2):.7f}")
</script>
<script type="text/x-python" data-part="solution">
def slope(scores, j, eps=1e-4):
    """How fast share j moves when score j moves."""
    up = list(scores)
    up[j] += eps
    return (softmax(up)[j] - softmax(scores)[j]) / eps

for scores in ([0, 0, 3, 1], [0, 0, 24, 8]):
    share = softmax(scores)[2]
    print(scores, f" cat's share {share:.7f}  slope {slope(scores, 2):.7f}")
</script>
<script type="text/x-python" data-part="check">
_s = slope([0, 0], 0)
assert _s > 0, f"slope([0, 0], 0) is {_s:.4f}. A higher score gives a higher share, so it must be positive: new share minus old share."
assert _s > 0.01, "That is only the change of the share. Divide it by eps to get the slope."
assert abs(_s - 0.25) < 0.001, f"slope([0, 0], 0) should be 0.25, which is 0.5 × 0.5. Yours is {_s:.4f}."
assert abs(slope([0, 0, 3, 1], 2) - 0.154) < 0.001, "The slope of cat should be 0.154. Compare the shares at position j."
</script>
<div data-hint>The new share is <code>softmax(up)[j]</code>. Subtract the old one, then divide by the size of the nudge.</div>
<div data-hint><code>(softmax(up)[j] - softmax(scores)[j]) / eps</code></div>
</py-cell>

0.154 against 0.0000001: more than a million times less. The scores are the same row, only 8 times larger.

### Step 4: the complete formula

Put both pieces into the head. The order is: scores, divide, hide, softmax, collect.

<py-cell id="s4-attention" title="Step 4 · formula 1, with the mask" uses="attention">
<script type="text/x-python" data-part="starter">
import math

def attention(Q, K, V):
    """Shares and collected values, one row per word."""
    root = math.sqrt(____)                                       # d: how many numbers has one key?
    scores = [[s / root for s in row] for row in matmul(Q, transpose(K))]
    shares = softmax_rows(____)
    return shares, matmul(shares, V)

Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
shares, out = attention(Q, K, V)
show("shares", shares, digits=3)
show("collected [a thing, a description]", out)
</script>
<script type="text/x-python" data-part="solution">
import math

def attention(Q, K, V):
    """Shares and collected values, one row per word."""
    root = math.sqrt(len(K[0]))                                  # d: how many numbers has one key?
    scores = [[s / root for s in row] for row in matmul(Q, transpose(K))]
    shares = softmax_rows(hide_future(scores))
    return shares, matmul(shares, V)

Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
shares, out = attention(Q, K, V)
show("shares", shares, digits=3)
show("collected [a thing, a description]", out)
</script>
<script type="text/x-python" data-part="check">
_a, _o = attention(Q, K, V)
assert _a[0][0] > 0.99, f"The first word gives itself only {_a[0][0]:.2f}. It sees later words. Use hide_future(scores)."
assert abs(_a[3][2] - 0.551) > 0.001, "You used len(K), the number of words. d is the length of ONE key: len(K[0])."
assert abs(_a[3][2] - 0.674) < 0.001, f"slept should give cat 0.674. Yours is {_a[3][2]:.3f}. Divide by the square root of len(K[0]), which is 2."
assert rounded([_o[3]]) == [[2.7, 0.32]], f"slept should collect [2.7, 0.32]. Yours: {rounded([_o[3]])[0]}."
</script>
<div data-hint><code>K</code> has one row per word. <code>K[0]</code> is one key.</div>
<div data-hint><code>len(K[0])</code> and <code>hide_future(scores)</code></div>
</py-cell>

`slept` gives `cat` 0.674 and collects `[2.7, 0.32]`. Before the division it was `[3.24, 0.16]`. This function is attention as the paper defines it, with the mask of a GPT.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 226" role="img" aria-label="The order: scores, divide by root d, hide the future with minus infinity, softmax, collect the values.">
  <text x="20" y="34" font-size="20">scores: Q @ K.T</text>
  <text x="20" y="76" font-size="20">÷ √d</text>
  <path class="ink hl" d="M18 85 Q44 90 70 83"/>
  <text x="20" y="118" font-size="20">later words: −∞</text>
  <path class="ink hl" d="M18 127 Q86 134 158 125"/>
  <text x="20" y="160" font-size="20">softmax, then @ V</text>
  <text x="20" y="206" font-size="17" class="soft">hide BEFORE softmax</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: remove the division.** Ten words with random keys of 256 numbers. One random query should learn to look at word 0. Each run gets 50 training steps. We try ten different random starts.

At the start a share is often nearly 1 for a wrong word.

<predict-q id="b1-p" kind="choice">

*With* the division, all ten queries learn it. How many learn it without?

- All ten, only slower
- <span data-correct>Some of them, by luck</span>
- None

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · ten queries try to learn" uses="attention">
<script type="text/x-python" data-part="starter">
import math

def learn(seed, divide, d=256, words=10, steps=50, rate=1):
    q, *keys = random_matrix(1 + words, d, new_rng(seed))
    shrink = 1 / math.sqrt(d) if divide else 1
    for _ in range(steps):
        shares = softmax([shrink * dot(q, k) for k in keys])
        miss = 1 - shares[0]                                       # the loss is miss ** 2
        slopes = [-2 * miss * shares[0] * ((j == 0) - s) for j, s in enumerate(shares)]     # one per score
        q = [x - rate * shrink * dot(slopes, column) for x, column in zip(q, transpose(keys))]
    return softmax([shrink * dot(q, k) for k in keys])[0]

for divide in (False, True):
    ends = [learn(seed, divide) for seed in range(1, 11)]
    print("divided:  " if divide else "as it is: ", rounded([ends])[0], " above 0.5:", sum(x > 0.5 for x in ends))
</script>
</py-cell>

<div slot="why">

**Three of ten.** The other seven stand at 0.00 after 50 steps. They did not learn slowly, they did not move: the wrong winner had nearly everything, word 0 had nearly nothing, and every slope contains `shares[0]`, which is almost 0.

The three lucky ones started with the largest shares for word 0: 0.66, 0.002 and 0.00006. All others began below 0.000001. So the head is not broken for certain. It depends on the seed, and that is worse to debug.

Is it only the learning rate? With a rate 10 times larger the result is again 3 against 10. With a rate 10 times smaller, 50 steps are too few for both: 2 against 1. A larger step does not help when the slope is zero.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: remove the mask.** The text is now four coin flips, +1 or −1. Positions 0, 1 and 2 each guess the next coin. Nobody can predict a fair coin. The best honest [loss](#/l/1-neural-networks/entropy-and-cross-entropy) is 0.693, the loss of saying "50%" (that is ln 2).

The head learns its table of scores directly, one number per pair of positions. We train it on all 16 possible texts, with and without the mask.

<predict-q id="b2-p" kind="choice">

What happens to the training loss without the mask?

- It stays at 0.693. A coin is a coin
- <span data-correct>It falls almost to 0</span>
- It rises, because the head sees too much

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · predicting coins" uses="attention">
<script type="text/x-python" data-part="starter">
import math
from itertools import product

FLIPS = list(product((-1, 1), repeat=4))                    # all 16 texts

def coin_loss(scores, w, mask):
    shares = softmax_rows(hide_future(scores) if mask else scores)
    total = 0
    for coins in FLIPS:
        for t in range(3):                                  # position t guesses coin t + 1
            guess = w[0] * dot(shares[t], coins)            # above 0: "it will be +1"
            total += math.log(1 + math.exp(-coins[t + 1] * guess))
    return total / (3 * len(FLIPS))

def train(mask, steps=60, rate=3, eps=1e-4):
    scores, w = [[0.0] * 4 for _ in range(4)], [1.0]
    cells = [(row, j) for row in scores[:3] for j in range(4)] + [(w, 0)]
    for _ in range(steps):
        base, slopes = coin_loss(scores, w, mask), []
        for row, j in cells:                                # nudge every number
            row[j] += eps
            slopes.append((coin_loss(scores, w, mask) - base) / eps)
            row[j] -= eps
        for (row, j), s in zip(cells, slopes):
            row[j] -= rate * s
    return scores, w

for mask in (True, False):
    scores, w = train(mask)
    print(f"mask {mask}: training loss {coin_loss(scores, w, mask):.3f}, while writing {coin_loss(scores, w, True):.3f}")
    print("   position 0 looks at", rounded([softmax_rows(hide_future(scores) if mask else scores)[0]])[0])
</script>
</py-cell>

<div slot="why">

**0.007. It predicts coins, almost perfectly.** Look at whom position 0 looks at: 0.88 of its share goes to position 1, where the answer is.

Then it has to write. The next coin does not exist yet, so there is nothing to copy. The loss is 2.066, three times worse than the honest 0.693, because the head is now *sure* of its nonsense.

With the mask the loss stays at 0.693, which is the truth about coins. **A training loss that looks too good is the symptom of a missing mask.** If your model beats what is possible, look for the leak first.

</div>
</break-it>

## In real models

**The paper.** You have now built every piece of formula 1:

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V$$

The authors give the reason for the root carefully: "We *suspect* that for large values of dₖ, the dot products grow large in magnitude, pushing the softmax function into regions where it has extremely small gradients." (Our emphasis. A gradient is the list of all slopes.) In the paper dₖ is 64, so each score is divided by 8.

The mask stands not in the formula but in the text beside it. They implement it "by masking out (setting to −∞) all values in the input of the softmax which correspond to illegal connections".

**The code.** nanoGPT, line by line your Step 4:

```python
att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))      # scores, divided
att = att.masked_fill(self.bias[:,:,:T,:T] == 0, float('-inf'))      # hidden
att = F.softmax(att, dim=-1)
y = att @ v
```

`k.size(-1)` is the length of one key, your `len(K[0])`.

**The function you will really call.** PyTorch has one function for these lines. nanoGPT calls it whenever the installed version has it:

```python
y = torch.nn.functional.scaled_dot_product_attention(q, k, v, attn_mask=None, dropout_p=..., is_causal=True)
```

The division is inside. The mask is **not** automatic: `is_causal` is `False` by default. Forget it, and you have Experiment 2.

**What to do with this as an engineer**

1. In attention code, find the root and the mask. One line each. If you see neither, look for a library call and its arguments. This lesson does not say what current models do: for a particular model, read its published code and config.
2. Keep the leak test from [the first lesson](#/l/3-transformer/attention-the-idea~a-test-that-finds-a-leak) in your tests: change the last token, and no earlier output may move.
3. Be suspicious of a training loss that is suddenly very good. Compare it with the loss while writing.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="Without the mask the training loss is 0.007 and the loss while writing is 2.066. With the mask both are 0.693.">
  <text x="150" y="34" font-size="18" class="soft">training</text>
  <text x="290" y="34" font-size="18" class="soft">writing</text>
  <text x="14" y="78" font-size="20">no mask</text>
  <text x="158" y="78" font-size="21">0.007</text>
  <text x="294" y="78" font-size="21">2.066</text>
  <path class="ink no" d="M286 72 L354 66"/>
  <text x="14" y="122" font-size="20">mask</text>
  <text x="158" y="122" font-size="21">0.693</text>
  <text x="294" y="122" font-size="21">0.693</text>
  <path class="ink hl" d="M154 131 Q250 140 350 130"/>
  <text x="14" y="170" font-size="19">predicting coins? it reads the answer.</text>
  <text x="14" y="200" font-size="17" class="soft">too good in training = look for the leak</text>
</svg>
</figure>

## Go deeper

### Why exactly the square root

Take one product, q₁ × k₁. Each number is random, centred on 0, and its average square is 1. Then the product is centred on 0 too, and its average square is 1 × 1 = 1. For numbers centred on 0, the average square is the [[variance]].

A score adds d such products. When you add independent things that are centred on 0, their variances add. (In the square of a sum there are also mixed terms, such as q₁k₁ × q₂k₂. They are positive as often as negative, so their average is 0.) So:

```
average square of the score  =  1 + 1 + … + 1  =  d
typical size                 =  √d
after dividing by √d         =  1
```

The paper has the same argument in a footnote: the dot product "has mean 0 and variance dₖ".

You need not trust randomness for this. With numbers that are only +1 or −1 you can list *every* pair of vectors and take the exact average. For d = 2 the scores are 2, 0, 0, −2 in equal numbers. The squares are 4, 0, 0, 4, average 2.

<py-cell id="d1-exact" title="Exercise · every pair, no luck" uses="attention">
<script type="text/x-python" data-part="starter">
from itertools import product

def average_square(d, size=1):
    """All vectors with d numbers of +size or -size, every one against every one."""
    vectors = list(product((-size, size), repeat=d))
    squares = [____]                         # one per pair (q, k)
    return sum(squares) / len(squares)

print("d = 1, 2, 3, 4:    ", [average_square(d) for d in (1, 2, 3, 4)])
print("d = 4, numbers ±3: ", average_square(4, size=3))
</script>
<script type="text/x-python" data-part="solution">
from itertools import product

def average_square(d, size=1):
    """All vectors with d numbers of +size or -size, every one against every one."""
    vectors = list(product((-size, size), repeat=d))
    squares = [dot(q, k) ** 2 for q in vectors for k in vectors]                         # one per pair (q, k)
    return sum(squares) / len(squares)

print("d = 1, 2, 3, 4:    ", [average_square(d) for d in (1, 2, 3, 4)])
print("d = 4, numbers ±3: ", average_square(4, size=3))
</script>
<script type="text/x-python" data-part="check">
_a = average_square(3)
assert _a != 9, "You paired each vector only with itself. Use two loops: for q in vectors for k in vectors."
assert _a != 0, "The plain average of the scores is 0. Square each score first."
assert _a == 3, f"average_square(3) should be exactly 3. Yours is {_a}."
assert average_square(4, 3) == 324, "With numbers of size 3, average_square(4, 3) should be 324."
</script>
<div data-hint>Two <code>for</code> in one list: every q with every k.</div>
<div data-hint><code>dot(q, k) ** 2 for q in vectors for k in vectors</code></div>
</py-cell>

Exactly 1, 2, 3, 4. The last line shows the limit of the trick. With numbers of size 3 the average square is 324, not 4: 9 for the query, 9 for the key, times d. Dividing by √4 = 2 leaves a typical size of 9.

So **√d corrects for the length of the vectors and for nothing else.** It assumes that the numbers have size 1, which [the initialisation](#/l/1-neural-networks/weight-initialisation) must provide. And training may make the numbers larger whenever a sharp choice is useful. That is wanted. The division gives a good start. It is not a limit.

### Where share × (1 − share) comes from

Softmax for one word is `p = e / total`, where `e = exp(score)` and `total` is the sum over all words. Raise this score by a tiny h. Then `e` grows by about `e × h`, and so does `total`:

```
new p  ≈  (e + e·h) / (total + e·h)
       ≈  p + h · p · (1 − p)
```

The top grows by the fraction h. The bottom grows by the smaller fraction p × h. The difference is h × (1 − p), as a fraction of p. That gives p × (1 − p).

All other shares must shrink, since they add up to 1. A word with share r loses p × r. For `slept`, raising the cat's score by a little h moves the shares like this:

| Word | share | moves by |
|---|---|---|
| `the` | 0.04 | −0.81 × 0.04 = −0.03 h |
| `tired` | 0.04 | −0.03 h |
| `cat` | 0.81 | +0.81 × 0.19 = +0.15 h |
| `slept` | 0.11 | −0.81 × 0.11 = −0.09 h |

They add up to 0. The largest possible slope is 0.25, at a share of one half. Both ends are flat.

### Hide before softmax, not after

A tempting version: run softmax on all scores, then set the shares of later words to 0. What goes wrong?

First, the rows no longer add up to 1. In our head the row of `tired` would keep 0.005 in total, because 0.98 had gone to `cat`, which is then erased. `tired` collects almost nothing. Second, how much it keeps depends on the hidden word. That is a leak: the future did not send its value, but it changed the volume.

You can repair it: divide each row by what is left.

<py-cell id="d2-after" title="Exercise · zeros after softmax, repaired" uses="attention">
<script type="text/x-python" data-part="starter">
def hide_after(scores, repair=True):
    """Softmax first, then zeros for the future, then make each row add up to 1 again."""
    rows = [[s if j <= t else 0 for j, s in enumerate(row)] for t, row in enumerate(softmax_rows(scores))]
    if not repair:
        return rows
    return [____ for row in rows]

raw = matmul(matmul(X, transpose(WQ)), transpose(matmul(X, transpose(WK))))
print("rows add up to", [round(sum(row), 3) for row in hide_after(raw, repair=False)])
print("repaired, same as -INF before softmax:", rounded(hide_after(raw), 9) == rounded(softmax_rows(hide_future(raw)), 9))

far = [[0, 800], [0, 0]]                    # the hidden word has a very high score
print("-INF before:", softmax_rows(hide_future(far))[0])
try:
    print("repaired:   ", hide_after(far)[0])
except ZeroDivisionError as error:
    print("repaired:    ZeroDivisionError,", error)
</script>
<script type="text/x-python" data-part="solution">
def hide_after(scores, repair=True):
    """Softmax first, then zeros for the future, then make each row add up to 1 again."""
    rows = [[s if j <= t else 0 for j, s in enumerate(row)] for t, row in enumerate(softmax_rows(scores))]
    if not repair:
        return rows
    return [[s / sum(row) for s in row] for row in rows]

raw = matmul(matmul(X, transpose(WQ)), transpose(matmul(X, transpose(WK))))
print("rows add up to", [round(sum(row), 3) for row in hide_after(raw, repair=False)])
print("repaired, same as -INF before softmax:", rounded(hide_after(raw), 9) == rounded(softmax_rows(hide_future(raw)), 9))

far = [[0, 800], [0, 0]]                    # the hidden word has a very high score
print("-INF before:", softmax_rows(hide_future(far))[0])
try:
    print("repaired:   ", hide_after(far)[0])
except ZeroDivisionError as error:
    print("repaired:    ZeroDivisionError,", error)
</script>
<script type="text/x-python" data-part="check">
_r = hide_after([[0, 0], [0, 0]])
assert _r[0] != [0.5, 0], "The first row still adds up to 0.5. Divide every share by the sum of its row."
assert _r != [[0.5, 0.0], [0.5, 0.5]] and len(_r[0]) == 2, f"Expected [[1, 0], [0.5, 0.5]]. Yours: {_r}."
assert _r == [[1, 0], [0.5, 0.5]], f"Expected [[1, 0], [0.5, 0.5]]. Yours: {_r}. A second softmax does not work: it gives the zeros a share again."
</script>
<div data-hint>A list inside a list: each <code>s</code> of the row, divided by the sum of that row.</div>
<div data-hint><code>[s / sum(row) for s in row]</code></div>
</py-cell>

The rows added up to 0.25, 0.005, 0.993 and 1. After the repair, all shares equal those of the −∞ version. In mathematics the two are the same.

On a computer they are not. If the hidden word has a very high score, softmax rounds the visible share to 0, and you divide 0 by 0. −∞ before softmax never computes with the hidden score at all. That is why everybody does it that way.

### Other masks, and three traps

Texts in a batch have different lengths. Short ones are filled up with a padding token, and a **padding mask** hides those. It is combined with the causal mask: a word is visible only if both allow it.

**Trap 1: a row with nothing visible.** If padding stands at the *left*, the first position sees only itself, and itself is padding. All scores of the row are −∞, and `softmax([-INF, -INF])` gives `[nan, nan]`. (`nan` means "not a number". Every sum with it is `nan` too, so it spreads through the model.) Let such a row see itself, and ignore its output.

**Trap 2: true means two things.** In PyTorch's `scaled_dot_product_attention`, `True` in a boolean mask means "may take part". In its `MultiheadAttention`, `True` means "not allowed". The documentation warns about this. With an inverted mask each word sees only its future, and the last word sees nothing at all, which is Trap 1.

**Trap 3: "minus a lot" instead of −∞.** Some code uses −1e9. In a 16-bit number the largest size is 65,504, so −1e9 does not fit. Python's own 16-bit format refuses it: "float too large to pack". Use −∞ or the lowest value of the type you compute in.

### What the mask buys

It looks like a restriction. It is also what makes GPT training and writing cheap.

- **Many exercises from one pass.** A text of 1,024 tokens gives 1,024 guesses, one per position, each honest. Without the mask you would have to cut the text and run it again for each guess.
- **Finished work stays valid.** While writing, a new token cannot change the results of earlier ones. So keys and values of earlier tokens are stored and reused. That is the [KV cache](#/l/7-inference/kv-cache).

When a model writes one token at a time with such a cache, only the newest token asks. Everything stored is its past, so there is nothing to hide. The mask is needed again when the prompt is read in one go.

The mask does not save work by itself. In the simple version the table for 1,024 tokens has 1,048,576 cells. All are computed, and 523,776 of them are then thrown away.

A model that only reads, such as [BERT](#/l/3-transformer/encoders-and-bert), has no causal mask: every word may look both ways. It pays with a different training task, because "guess the next word" would be the coin experiment.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Training loss far too good, written text is nonsense | No causal mask, or `is_causal` forgotten | Change the last token. Do earlier outputs move? |
| Loss does not fall, depends on the seed | No division, or numbers that start too large | Print the largest share per row before training. Near 1 is bad |
| All shares nearly equal, for every text | Divided by d instead of √d, or divided twice | Compare the typical score with 1. The library call already divides |
| `nan` after the first step | A row with nothing visible | Look for rows that are −∞ everywhere |
| Each word sees only later words | The boolean mask is inverted | Row 0 must see itself |
| Works alone, wrong in a batch | Padding is visible | Run one text alone and with a longer neighbour. Same output? |

### Harder exercises

1. Divide by d instead of √d. What is the typical size of a score at d = 256? (√256 / 256 = 0.06. The shares are nearly a plain average, for any content.)
2. In our small head, change `WQ` so that attention *with* the division gives the old shares back. (Multiply all numbers in `WQ` by √2. For one fixed d, the division can be undone by the matrices. It matters at the start of training.)
3. In Experiment 2, let position 3 guess a fifth coin. Which loss can it reach without a mask? (0.693. Its answer is not in the table.)
4. Shift the mask by one: `j <= t + 1`. Predict the coin loss, then run it. (It falls as without a mask: the one word that was let in is the answer.)
5. Write a mask in which each word sees only itself and the word before it. (`t - 1 <= j <= t`. This is the smallest [sliding window](#/l/4-architectures/sliding-window-and-sparse-attention).)

### Interview questions

**Why divide by √dₖ?** With numbers of mean 0 and variance 1, a dot product of dₖ terms has variance dₖ, so its typical size is √dₖ. Large scores saturate softmax: one share near 1, slopes near 0, and learning stalls. Dividing brings the size back to 1 for every dₖ.

**Why √dₖ and not dₖ?** The *variance* grows with dₖ, the size grows with its root. Dividing by dₖ makes the scores tiny and the attention a plain average.

**What is a causal mask, and where does it go?** It sets the scores of later positions to −∞, before softmax. Then their share is exactly 0, and the other shares add up to 1. It is needed because all positions are trained at the same time and the answer of each one stands in the input.

**Your GPT reaches a loss far below everybody else's. What do you check?** A leak from the future. I change the last token and see whether earlier outputs move. I check the mask, its direction, and that targets are shifted by exactly one position.

**Do you need the mask while generating?** With a cache and one new token at a time, no: only the last token asks, and it may see everything. For reading the prompt in one pass, yes.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why are attention scores divided by √d?

<div slot="answer">

A score adds d products, so its typical size grows like √d. Large scores make softmax pick one winner, its slope goes to 0, and training stalls. Dividing keeps the size near 1.

</div>
</recall-q>
<recall-q id="r2">

What does a head learn without the causal mask, and how do you notice?

<div slot="answer">

It copies the next word from the input. The training loss is too good, and the loss while writing is bad.

</div>
</recall-q>
<recall-q id="r3">

Why −∞ before softmax, and not 0 after it?

<div slot="answer">

After softmax the hidden words have already taken their part, so the rows do not add up to 1 and depend on the future. With −∞ the hidden score never enters.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vaswani-attention-2017,pytorch-sdpa,karpathy-lets-build-gpt"></res-list>
