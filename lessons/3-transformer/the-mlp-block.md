---
id: 3-transformer/the-mlp-block
title: The feed-forward block
build: The second half of every transformer layer. Neurons that read one word at a time and write new facts into it, first with ReLU, then with GELU, then with the gate that Llama uses.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "neuron", "slope-by-nudging"]
widget: the-mlp-block
sources:
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017-06-12
  - Shazeer, GLU Variants Improve Transformer | https://arxiv.org/abs/2002.05202 | 2020-02-12
  - Hendrycks and Gimpel, Gaussian Error Linear Units (GELUs) | https://arxiv.org/abs/1606.08415 | 2016-06-27
  - Geva et al., Transformer Feed-Forward Layers Are Key-Value Memories | https://arxiv.org/abs/2012.14913 | 2020-12-29
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Meta, Llama 3, model.py | https://github.com/meta-llama/llama3/blob/main/llama/model.py | opened 2026-12-26
  - OpenAI, gpt-2, model.py | https://github.com/openai/gpt-2/blob/master/src/model.py | opened 2026-12-26
  - Hugging Face, SmolLM2-135M, config.json | https://huggingface.co/HuggingFaceTB/SmolLM2-135M/blob/main/config.json | opened 2026-12-26
---

After [attention](#/l/3-transformer/self-attention) and [the plus](#/l/3-transformer/residuals-and-layernorm), the vector of `cat` says: a thing, alive, described. Attention brought the pieces together. But it can only *add up* what other words hand over. Nobody has yet drawn the conclusion: this is a **described thing**.

Drawing conclusions is the job of the second half of every transformer layer, the [[feed-forward block|feed-forward-block]]. It is a small [MLP](#/l/1-neural-networks/an-mlp), and you know its parts. New today: what it does inside a transformer, why it sees only one word at a time, and the two forms that replaced the 2017 one.

### What runs on this page

- **The four words with invented numbers**, taken from the end of the last lesson, and **two neurons whose weights we chose by hand**. No model made them, and no language model runs. One comparison in Go deeper really trains small blocks of 28 numbers.
- We leave out the normalisation in front of the block, so that the numbers stay readable. A real model has it.

## Predict

Here are the words, with rounded numbers. The fourth position is new and still empty.

| Word | names a thing | is alive | describes | a described thing |
|---|---|---|---|---|
| `the` | 0 | 0 | 0 | 0 |
| `tired` | 0 | 0 | 3 | 0 |
| `cat` | 2 | 1 | 2 | 0 |
| `slept` | 2 | 2 | 0 | 0 |

A [neuron](#/l/1-neural-networks/a-neuron) with the weights `[1, 0, 1, 0]` and the bias −3 reads each word. Then [[ReLU|relu]] turns negative scores into 0.

<predict-q id="p-cat" kind="number" answer="1">

What does the neuron answer for `cat`?

<div slot="reveal">

**1.** 2 + 2 − 3 = 1. For the others: `tired` 0 + 3 − 3 = 0, `slept` 2 + 0 − 3 = −1, which becomes 0, and `the` −3, which becomes 0.

It fires only for the word that is a thing *and* is described. The bias sets the bar so high that one of the two is not enough. Attention cannot do this: a share times a value has no bar.

</div>
</predict-q>

## Play

You turn the weights of neuron 1. The curve is the activation, and the dot is where the chosen word lands.

1. Press each word. Who switches the neuron on, and what is written then?
2. Raise the bias from −3 to −1. Who else becomes "a described thing"?
3. Go back to −3 and press **No bend**. What is written for `the`?

<fact-bench id="bench"></fact-bench>

The player follows the word, the weights and the activation you chose.

<flow-player flow="one-word-through" input-from="#bench" title="One word through the block"></flow-player>

## The idea

### Read, switch on, write

Each hidden neuron has two lists of weights:

- its **key**: what it looks for in the word. Key · word, plus a bias, is its score.
- its **value**: what it adds to the word if it is on.

```
hidden  =  activation( key · word + bias )        one number per neuron
change  =  hidden₁ · value₁ + hidden₂ · value₂ + …
word    =  word + change                          the plus of the last lesson
```

The second line is the weighted sum that you know from attention. There a word collects from other *words*. Here it collects from *neurons*. And the weights are not shares: they need not add up to 1, and most may be 0.

The names key and value for this block come from a paper by Geva and others. They are a way of reading it, not a different formula. One difference from attention: there, keys and values are computed from the words of each text. Here they are stored weights, the same for every text, one pair per neuron.

<figure class="hand-note">
<svg viewBox="0 0 440 224" role="img" aria-label="Attention: words look at other words. Feed-forward: each word goes alone through the same neurons, which read with a key and write with a value.">
  <text x="14" y="34" font-size="20">attention: between words</text>
  <text x="26" y="84" font-size="19">tired</text>
  <text x="112" y="84" font-size="19">cat</text>
  <path class="ink" d="M118 64 C104 42 62 42 48 62 M46 50 L47 64 L60 59"/>
  <text x="14" y="130" font-size="20">feed-forward: inside one word</text>
  <text x="26" y="176" font-size="19">cat</text>
  <path class="ink" d="M62 170 L108 170 M99 164 L109 170 L99 176"/>
  <text x="118" y="176" font-size="19">neurons</text>
  <path class="ink" d="M188 170 L234 170 M225 164 L235 170 L225 176"/>
  <text x="244" y="176" font-size="19">cat + a new fact</text>
  <path class="ink hl" d="M242 185 Q312 192 388 183"/>
  <text x="66" y="206" font-size="16" class="soft">key: read</text>
  <text x="194" y="206" font-size="16" class="soft">value: write</text>
</svg>
</figure>

### One word at a time

The paper says the block is applied "to each position separately and identically". Every word goes through the same neurons, and no word sees another. For engineers: it is a `map` over the words, and attention is the only step that reads across them.

<predict-q id="i-order" kind="choice">

You change `slept` to another word. What happens to the change that the feed-forward block writes for `cat`?

- It changes, because the sentence is different
- <span data-correct>Nothing</span>

<div slot="reveal">

**Nothing.** The block reads only the vector of `cat`. In this case attention did not change it either: `slept` comes later, and the [mask](#/l/3-transformer/scaling-and-the-causal-mask) hides it.

</div>
</predict-q>

### Softer bends

ReLU is exactly 0 for every negative score, and there its slope is 0 too. A neuron that is negative for every example gets no blame and cannot come back: a [[dead neuron|dead-neuron]].

GPT-2 and its relatives use [[GELU|gelu]]. It multiplies the score by a number between 0 and 1: the chance that a random number from the bell curve is smaller than the score. High score, factor near 1. Low score, factor near 0. Llama uses [[SiLU|silu]], also called Swish: the same idea with a [sigmoid](#/l/1-neural-networks/a-neuron) as the factor.

### The gate

The 2020 form goes one step further. Give each neuron a **second** key, the gate, and multiply:

```
hidden  =  silu( key · word )  ×  ( gate · word )
```

This is [[SwiGLU|swiglu]]. One dot product asks "is this my case?", the other says "how much?", and both read the same word. Multiplying also gives an AND without any bias: if one of the two is 0, the result is 0.

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="The word goes to the key, then through SiLU, and also to the gate. The two results are multiplied, and the product is written with the value.">
  <text x="14" y="84" font-size="20">word</text>
  <path class="ink" d="M62 72 L108 46 M96 46 L110 45 L103 57"/>
  <path class="ink" d="M62 84 L108 112 M103 101 L110 113 L96 112"/>
  <text x="116" y="48" font-size="19">key → silu</text>
  <text x="116" y="122" font-size="19">gate</text>
  <path class="ink" d="M212 46 L252 70 M247 59 L254 71 L240 71"/>
  <path class="ink" d="M160 114 L252 86 M239 84 L254 85 L244 95"/>
  <circle class="ink hl" cx="274" cy="78" r="17"/>
  <text x="267" y="85" font-size="22">×</text>
  <path class="ink" d="M294 78 L332 78 M322 72 L333 78 L322 84"/>
  <text x="340" y="84" font-size="19">value</text>
  <text x="116" y="70" font-size="16" class="soft">my case?</text>
  <text x="116" y="144" font-size="16" class="soft">how much?</text>
  <text x="14" y="168" font-size="17" class="soft">three matrices instead of two</text>
</svg>
</figure>

## Code along

Four steps. Already loaded: `ROWS` with the four words and their exact numbers, `KEYS`, `BIAS` and `VALUES` of two neurons, and `dot`. Neuron 1 is the one from Predict. Neuron 2 looks for a word that describes and is *not* a thing, and takes some "describes" away.

### Step 1: the block

`spread_out(hidden, values)` is supplied: it adds up all values, each times its hidden number.

<py-cell id="s1-block" title="Step 1 · read, bend, write" uses="feed_forward">
<script type="text/x-python" data-part="starter">
def feed_forward(X, keys, values, bias, act):
    """One row per word in, one row per word out."""
    out = []
    for x in X:                                                # each word alone
        hidden = [____ for k, b in zip(keys, bias)]            # one number per neuron
        out.append(____)
    return out

change = feed_forward(ROWS, KEYS, VALUES, BIAS, relu)
for word, x, c in zip(WORDS, ROWS, change):
    print(f"{word:6} change {[round(v, 2) for v in c]}   after the plus {[round(a + b, 2) for a, b in zip(x, c)]}")
</script>
<script type="text/x-python" data-part="solution">
def feed_forward(X, keys, values, bias, act):
    """One row per word in, one row per word out."""
    out = []
    for x in X:                                                # each word alone
        hidden = [act(dot(k, x) + b) for k, b in zip(keys, bias)]            # one number per neuron
        out.append(spread_out(hidden, values))
    return out

change = feed_forward(ROWS, KEYS, VALUES, BIAS, relu)
for word, x, c in zip(WORDS, ROWS, change):
    print(f"{word:6} change {[round(v, 2) for v in c]}   after the plus {[round(a + b, 2) for a, b in zip(x, c)]}")
</script>
<script type="text/x-python" data-part="check">
_o = feed_forward([[1, 0], [0, 5]], [[2, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [10, 10]], [0, -6, 0], relu)
assert len(_o) == 2 and len(_o[0]) == 2, f"Two words with 2 numbers go in, so 2 rows of 2 must come out. Yours: {_o}. Write with spread_out(hidden, values)."
assert _o[1] != [50, 49], "A negative score got through. Bend it: act(dot(k, x) + b)."
assert _o[1] != [50, 55], "The bias must be added BEFORE the bend: act(dot(k, x) + b)."
assert _o == [[12, 10], [50, 50]], f"Expected [[12, 10], [50, 50]]. You returned {_o}. The hidden numbers are act(key · word + bias)."
</script>
<div data-hint>Score first: <code>dot(k, x) + b</code>. Then <code>act(…)</code> around it.</div>
<div data-hint><code>spread_out(hidden, values)</code></div>
</py-cell>

`cat` gets 0.97 in the fourth position: a new fact, which no word handed over. `tired` loses 1 of its 3 in "describes", because a value may also be negative. For `the` and `slept` both neurons stay silent.

Later layers can now ask for "a described thing" with one query.

### Step 2: the soft activations

`math.erf` gives you the bell curve: the chance that a random number is smaller than z is `0.5 * (1 + math.erf(z / math.sqrt(2)))`.

<py-cell id="s2-bends" title="Step 2 · GELU and SiLU" uses="feed_forward">
<script type="text/x-python" data-part="starter">
def gelu(z):
    chance = 0.5 * (1 + math.erf(z / math.sqrt(2)))
    return ____

def silu(z):
    return ____                       # the same idea with sigmoid(z)

def slope(f, z):
    return (f(z + 1e-5) - f(z - 1e-5)) / 2e-5

print(" score    relu    gelu    silu  | slope of relu, gelu, silu")
for z in (-3, -1, 1, 3):
    print(f"{z:6}", "".join(f"{f(z):8.3f}" for f in (relu, gelu, silu)), " |", "".join(f"{slope(f, z):8.3f}" for f in (relu, gelu, silu)))
</script>
<script type="text/x-python" data-part="solution">
def gelu(z):
    chance = 0.5 * (1 + math.erf(z / math.sqrt(2)))
    return z * chance

def silu(z):
    return z * sigmoid(z)             # the same idea with sigmoid(z)

def slope(f, z):
    return (f(z + 1e-5) - f(z - 1e-5)) / 2e-5

print(" score    relu    gelu    silu  | slope of relu, gelu, silu")
for z in (-3, -1, 1, 3):
    print(f"{z:6}", "".join(f"{f(z):8.3f}" for f in (relu, gelu, silu)), " |", "".join(f"{slope(f, z):8.3f}" for f in (relu, gelu, silu)))
</script>
<script type="text/x-python" data-part="check">
assert abs(gelu(1) - 1) > 0.01 and abs(gelu(3)) > 1.5, f"gelu(3) should be close to 3. Yours is {gelu(3):.3f}. The chance is only the factor: multiply the score by it."
assert abs(gelu(1) - 0.8413) < 1e-3, f"gelu(1) should be 0.841. Yours is {gelu(1):.3f}: z times the chance."
assert abs(silu(3)) > 1.5, f"silu(3) should be 2.858. Yours is {silu(3):.3f}. The sigmoid is only the factor: multiply the score by it."
assert abs(silu(1) - 0.7311) < 1e-3, f"silu(1) should be 0.731. Yours is {silu(1):.3f}: z * sigmoid(z)."
assert gelu(-1) < 0 and silu(-1) < 0, "Both are slightly negative at -1. No cut at zero is needed."
</script>
<div data-hint>In both, a factor between 0 and 1 multiplies the score itself.</div>
<div data-hint><code>z * chance</code> and <code>z * sigmoid(z)</code></div>
</py-cell>

At a score of 3 all three nearly agree. At −1 they differ: ReLU says 0 with slope 0. GELU says −0.159 with a slope of −0.083. That is little, but it is not nothing, so training still has a hold on the neuron. Far below zero the soft ones go flat too: at −3 GELU's slope is −0.012.

### Step 3: add the gate

Here is one gated neuron, without a bias. Its key reads "names a thing", its gate reads "describes".

<py-cell id="s3-gate" title="Step 3 · SwiGLU" uses="feed_forward">
<script type="text/x-python" data-part="starter">
def swiglu(X, keys, gates, values, act=silu):
    out = []
    for x in X:
        hidden = [____ for k, g in zip(keys, gates)]
        out.append(spread_out(hidden, values))
    return out

print("key", GATED_KEYS[0], " gate", GATES[0], " value", GATED_VALUES[0])
for word, c in zip(WORDS, swiglu(ROWS, GATED_KEYS, GATES, GATED_VALUES)):
    print(f"{word:6} change {[round(v, 2) for v in c]}")
</script>
<script type="text/x-python" data-part="solution">
def swiglu(X, keys, gates, values, act=silu):
    out = []
    for x in X:
        hidden = [act(dot(k, x)) * dot(g, x) for k, g in zip(keys, gates)]
        out.append(spread_out(hidden, values))
    return out

print("key", GATED_KEYS[0], " gate", GATES[0], " value", GATED_VALUES[0])
for word, c in zip(WORDS, swiglu(ROWS, GATED_KEYS, GATES, GATED_VALUES)):
    print(f"{word:6} change {[round(v, 2) for v in c]}")
</script>
<script type="text/x-python" data-part="check">
_o = swiglu([[1.0, -2.0]], [[1, 0]], [[0, 1]], [[1]])[0][0]
assert _o < 0, f"The gate may be negative and flip the sign: silu(1) times -2 is -1.46. Yours is {_o:.2f}. Only the key goes through the activation, not the gate."
assert abs(_o + 1.4621) < 1e-3, f"silu(1) times -2 is -1.46. Yours is {_o:.2f}. The bend goes around the key's score, then multiply by dot(g, x)."
</script>
<div data-hint>Two dot products per neuron. Only the first one is bent.</div>
<div data-hint><code>act(dot(k, x)) * dot(g, x)</code></div>
</py-cell>

`cat` gets 0.87, `tired` gets 0, and `slept` gets 0.03, because it has 0.08 of "describes". One neuron, an AND, and no bias.

### Step 4: what it costs

A plain block has two matrices: keys (hidden × d) and values (hidden × d), where `d` is the number of numbers per word. A gated block has three. To compare them fairly, the gated one gets fewer neurons, so that the number of weights stays the same.

<py-cell id="s4-size" title="Step 4 · equal weights" uses="feed_forward">
<script type="text/x-python" data-part="starter">
def weights(d, hidden, gated):
    """Weights in one block, without biases."""
    return ____

def gated_size(d):
    """Hidden neurons for a gated block with as many weights as a plain one with 4 × d."""
    return ____

for d in (768, 576):
    plain, gated = 4 * d, gated_size(d)
    print(f"d = {d}: plain {plain:,} neurons, {weights(d, plain, False):,} weights   gated {gated:,} neurons, {weights(d, gated, True):,} weights")
</script>
<script type="text/x-python" data-part="solution">
def weights(d, hidden, gated):
    """Weights in one block, without biases."""
    return (3 if gated else 2) * d * hidden

def gated_size(d):
    """Hidden neurons for a gated block with as many weights as a plain one with 4 × d."""
    return 2 * 4 * d // 3

for d in (768, 576):
    plain, gated = 4 * d, gated_size(d)
    print(f"d = {d}: plain {plain:,} neurons, {weights(d, plain, False):,} weights   gated {gated:,} neurons, {weights(d, gated, True):,} weights")
</script>
<script type="text/x-python" data-part="check">
assert weights(10, 40, False) == 800, f"d = 10 and 40 neurons: two matrices of 400 make 800 weights. Yours: {weights(10, 40, False)}."
assert weights(10, 40, True) == 1200, f"The gate is a third matrix of the same size: 1,200. Yours: {weights(10, 40, True)}."
assert gated_size(768) != 3072, "With 4 × d neurons the gated block has half as many weights again. Take two thirds of 4 × d."
assert gated_size(768) == 2048, f"gated_size(768) should be 2048. Yours is {gated_size(768)}. Three matrices instead of two: take 2/3 of 4 × d."
</script>
<div data-hint>3 × d × gated must equal 2 × d × plain.</div>
<div data-hint><code>2 * 4 * d // 3</code></div>
</py-cell>

768 and 3,072 are nanoGPT's sizes. 576 and **1,536** are the sizes in the config file of SmolLM2-135M, a gated model. You just derived its odd-looking number.

## Break it

<break-it id="b1">

**Experiment 1: no bend.** Take the activation out. Keys, bias and values stay.

<predict-q id="b1-p" kind="choice">

What does the fourth position, "a described thing", get now?

- The same: only `cat` gets something
- <span data-correct>Nearly every word gets a number, and the largest in size is for `the`</span>
- Nobody gets anything

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two matrices, or one?" uses="feed_forward">
<script type="text/x-python" data-part="starter">
flat = feed_forward(ROWS, KEYS, VALUES, BIAS, act=float)          # float leaves a number as it is
M = [[sum(v[i] * k[j] for k, v in zip(KEYS, VALUES)) for j in range(4)] for i in range(4)]
shift = spread_out(BIAS, VALUES)
for word, x, c in zip(WORDS, ROWS, flat):
    one = [dot(m, x) + s for m, s in zip(M, shift)]
    print(f"{word:6} block {[round(v, 2) for v in c]}   one matrix {[round(v, 2) for v in one]}")
</script>
</py-cell>

<div slot="why">

**`the` gets −3, `slept` gets −1.3, `cat` 0.97, `tired` 0.** Without the bend a neuron never stays silent. Its bias alone writes −3 into a word with no meaning at all.

And the right column shows the deeper loss: one single matrix `M` gives the same results. Two matrices without a bend between them [melt into one](#/l/1-neural-networks/matrices~break-it). All hidden neurons, thousands in a real model, would then do the work of one small table. The bend is what makes the width worth its price.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: no bend in the gated block.** Now take SiLU out of SwiGLU as well. What is left is key · word times gate · word. A quick test for "it is only a matrix": double the input, and the output must double.

<predict-q id="b2-p" kind="number" answer="4">

By which factor does the output of the gated block grow, without any activation?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a gate without a bend" uses="feed_forward">
<script type="text/x-python" data-part="starter">
twice = [[2 * v for v in x] for x in ROWS]
blocks = {
    "plain, no bend": lambda X: feed_forward(X, KEYS, VALUES, act=float),      # without a bias, for a clean test
    "gated, no bend": lambda X: swiglu(X, GATED_KEYS, GATES, GATED_VALUES, act=float),
}
for name, block in blocks.items():
    once, doubled = block(ROWS)[2][3], block(twice)[2][3]                       # word 2 is cat, position 3 the new fact
    print(f"{name}: {once:.2f} -> {doubled:.2f}, factor {doubled / once:.2f}")
</script>
</py-cell>

<div slot="why">

**4.** Both factors double, so the product grows four times. No matrix does that. The multiplication is itself a bend. (The test works in one direction only. A block with ReLU and no bias also doubles, and it is not a matrix.)

So the gate does not only decorate the activation. It brings a second way to bend, and one that can multiply two features of a word. The paper tested exactly this form under the name "bilinear": in its longer runs it beat the plain ReLU block, with a score of 1.648 against 1.677 (lower is better). SwiGLU reached 1.636.

</div>
</break-it>

## In real models

**The 2017 form** is your Step 1 with ReLU: `FFN(x) = max(0, xW₁ + b₁)W₂ + b₂`, with 512 numbers per token and 2,048 hidden neurons.

**GPT-2 style.** nanoGPT's whole block, without its dropout:

```python
self.c_fc   = nn.Linear(config.n_embd, 4 * config.n_embd, bias=config.bias)
self.gelu   = nn.GELU()
self.c_proj = nn.Linear(4 * config.n_embd, config.n_embd, bias=config.bias)
```

`c_fc` holds the keys and `c_proj` the values.

**Llama style.** The line that computes the block in Llama 3's code:

```python
return self.w2(F.silu(self.w1(x)) * self.w3(x))
```

`w1` holds the keys, `w3` the gates, `w2` the values. There is no bias. Just above it stands your Step 4: `hidden_dim = int(2 * hidden_dim / 3)`, then rounded up to a multiple of a round number.

**Where the weights are.** This block holds most of a small model's numbers: [59% of SmolLM2-135M](#/l/1-neural-networks/an-mlp~where-the-numbers-are).

**What we know about the neurons.** Geva and others looked at which texts switch on single neurons in a trained model. They report patterns that people could name, "shallow" ones such as a certain last word in lower layers and more of meaning in upper layers. <claim-tag kind="documented"></claim-tag> Our "a described thing" is invented. Real neurons come without names, and many react to several unrelated things: see [superposition](#/l/15-interpretability/superposition).

<figure class="hand-note">
<svg viewBox="0 0 440 196" role="img" aria-label="Crossed out: the block mixes words. Right: attention mixes words, the block works inside one word.">
  <text x="14" y="38" font-size="20">feed-forward mixes the words</text>
  <path class="ink no" d="M10 33 L262 25"/>
  <text x="14" y="84" font-size="20">attention: which words?   between</text>
  <text x="14" y="116" font-size="20">feed-forward: so what?   inside</text>
  <path class="ink hl" d="M12 125 Q140 132 278 123"/>
  <text x="14" y="156" font-size="17" class="soft">one layer = both, each with norm and plus</text>
  <text x="14" y="182" font-size="17" class="soft">bend = max(0, ·), GELU, or a gate</text>
</svg>
</figure>

**What to do with this as an engineer**

1. Read `hidden_act` and `intermediate_size` in a model's config file. They tell you which form it is and how wide.
2. Do not swap activations in a model with loaded weights. No shape changes, and every number does.
3. The cost of this block grows with the number of tokens, not with its square. Long texts make attention expensive, not this.

## Go deeper

### Which bend is better? It depends on the target

"SwiGLU is better" is a result about language models. Here is why you should not carry it over to everything. We train a ReLU block and a SwiGLU block with 28 numbers each on 40 points. First the target is |a|, then a × b.

<py-cell id="d0-race" title="A race with equal weights" uses="feed_forward">
<script type="text/x-python" data-part="starter">
targets = {"|a|": lambda a, b: abs(a), "a x b": lambda a, b: a * b}
for name, target in targets.items():
    for kind in ("relu", "swiglu"):
        print(f"{name:6} {kind:7}", "  ".join(f"{learn(kind, target, seed):.4f}" for seed in (1, 2)))
</script>
</py-cell>

For |a|, which has a sharp corner, ReLU wins in all starts: 0.0001 against 0.0070 in the first. For a × b the gate wins in all starts: 0.0039 against 0.0109. We ran five starts of each, and the winner was the same every time. A corner is what ReLU is made of, and a product is what a gate is made of. So for your own small model, try both.

And in a language model? Table 1 of the GLU paper lists the loss on held-out text for blocks with equal numbers of weights, after the longer runs:

| block | loss, lower is better |
|---|---|
| ReLU | 1.677 |
| GELU | 1.679 |
| Swish (SiLU) | 1.683 |
| Bilinear | 1.648 |
| SwiGLU | 1.636 |
| GEGLU, a gate with GELU | 1.633 |

Look at the groups. The three ungated blocks lie within 0.006 of each other. The gated ones are 0.03 to 0.05 lower. So the gate made the difference, and not the softness of the curve. On why, the author writes: "We offer no explanation as to why these architectures seem to work; we attribute their success, as all else, to divine benevolence." In an interview, say that the reason is not known, and that the evidence is measurements.

### Two GELUs

The GELU paper also gives an approximation that needs no bell-curve function. OpenAI's GPT-2 code uses it:

```python
return 0.5*x*(1+tf.tanh(np.sqrt(2/np.pi)*(x+0.044715*tf.pow(x, 3))))
```

PyTorch's `nn.GELU()` computes the exact one unless you pass `approximate='tanh'`. How much does it matter if you mix them up?

<py-cell id="d1-tanh" title="Exercise · exact against approximate" uses="feed_forward">
<script type="text/x-python" data-part="starter">
def gelu_tanh(z):
    """The approximation of the GPT-2 code, for one number."""
    return ____

def largest_gap(f, g):
    """(the largest difference, the score where it happens), for scores from -6 to 6 in steps of 0.001."""
    return max(____ for i in range(-6000, 6001))

print("gap between the two GELUs: %.5f at %.3f" % largest_gap(gelu, gelu_tanh))
print("gap between GELU and ReLU: %.5f at %.3f" % largest_gap(gelu, relu))
</script>
<script type="text/x-python" data-part="solution">
def gelu_tanh(z):
    """The approximation of the GPT-2 code, for one number."""
    return 0.5 * z * (1 + math.tanh(math.sqrt(2 / math.pi) * (z + 0.044715 * z ** 3)))

def largest_gap(f, g):
    """(the largest difference, the score where it happens), for scores from -6 to 6 in steps of 0.001."""
    return max((abs(f(i / 1000) - g(i / 1000)), i / 1000) for i in range(-6000, 6001))

print("gap between the two GELUs: %.5f at %.3f" % largest_gap(gelu, gelu_tanh))
print("gap between GELU and ReLU: %.5f at %.3f" % largest_gap(gelu, relu))
</script>
<script type="text/x-python" data-part="check">
assert abs(gelu_tanh(1) - 0.8412) < 2e-4, f"gelu_tanh(1) should be 0.841. Yours is {gelu_tanh(1):.4f}. Compare the brackets: 0.5 * z * (1 + tanh(sqrt(2/pi) * (z + 0.044715 * z ** 3)))."
_g = largest_gap(gelu, gelu_tanh)
assert isinstance(_g, tuple) and len(_g) == 2, "largest_gap returns two numbers: the difference and the score. Give max() a tuple for every i."
assert _g[0] > 0, "The largest gap is 0? A difference may be negative: use abs()."
assert abs(_g[0] - 0.000473) < 1e-5, f"The largest gap should be 0.00047. Yours is {_g[0]:.5f}. The scores are i / 1000."
</script>
<div data-hint>Translate the GPT-2 line: <code>np.sqrt</code> becomes <code>math.sqrt</code>, <code>tf.pow(x, 3)</code> becomes <code>z ** 3</code>.</div>
<div data-hint><code>(abs(f(i / 1000) - g(i / 1000)), i / 1000)</code></div>
</py-cell>

At most 0.00047, near a score of −2.7 or 2.7. Between GELU and ReLU it is up to 0.17, some 360 times more. So mixing up the two GELUs moves digits far behind the point. It will break a test that compares outputs to six digits, and it is a typical reason for "my port is nearly right". Using ReLU instead is a different model. Hugging Face marks the approximate one as `gelu_new` in the config of GPT-2.

### How a gate learns

Take one gated neuron: `y = silu(z) × u`, with `z = key · x` and `u = gate · x`. Both lists of weights read the same `x`. The blame of each follows from the product: move one factor, and the other one says how much that matters.

- The gate's weight i: `silu(z) × xᵢ`. The more the neuron is on, the more the gate learns.
- The key's weight i: `slope of silu at z × u × xᵢ`. The wider the gate is open, the more the key learns.

The slope of SiLU, with `s = sigmoid(z)`, is `s + z × s × (1 − s)`.

<py-cell id="d2-gate" title="Exercise · slopes of a gated neuron" uses="feed_forward">
<script type="text/x-python" data-part="starter">
def gated_slopes(key, gate, x):
    """How much silu(key · x) * (gate · x) moves for each weight. Two lists: for the key, for the gate."""
    z, u = dot(key, x), dot(gate, x)
    s = sigmoid(z)
    for_key = [____ for v in x]
    for_gate = [____ for v in x]
    return for_key, for_gate

def by_nudging(key, gate, x, e=1e-5):
    f = lambda k, g: silu(dot(k, x)) * dot(g, x)
    move = lambda w, i, by: w[:i] + [w[i] + by] + w[i + 1:]
    return ([(f(move(key, i, e), gate) - f(move(key, i, -e), gate)) / (2 * e) for i in range(len(x))],
            [(f(key, move(gate, i, e)) - f(key, move(gate, i, -e))) / (2 * e) for i in range(len(x))])

for name, f in (("formula", gated_slopes), ("nudging", by_nudging)):
    print(name, [[round(v, 3) for v in part] for part in f([0.5, -1.5], [1.0, 0.5], [2.0, 1.0])])
</script>
<script type="text/x-python" data-part="solution">
def gated_slopes(key, gate, x):
    """How much silu(key · x) * (gate · x) moves for each weight. Two lists: for the key, for the gate."""
    z, u = dot(key, x), dot(gate, x)
    s = sigmoid(z)
    for_key = [(s + z * s * (1 - s)) * u * v for v in x]
    for_gate = [silu(z) * v for v in x]
    return for_key, for_gate

def by_nudging(key, gate, x, e=1e-5):
    f = lambda k, g: silu(dot(k, x)) * dot(g, x)
    move = lambda w, i, by: w[:i] + [w[i] + by] + w[i + 1:]
    return ([(f(move(key, i, e), gate) - f(move(key, i, -e), gate)) / (2 * e) for i in range(len(x))],
            [(f(key, move(gate, i, e)) - f(key, move(gate, i, -e))) / (2 * e) for i in range(len(x))])

for name, f in (("formula", gated_slopes), ("nudging", by_nudging)):
    print(name, [[round(v, 3) for v in part] for part in f([0.5, -1.5], [1.0, 0.5], [2.0, 1.0])])
</script>
<script type="text/x-python" data-part="check">
_a = [1.0, -0.3], [0.4, 0.9], [1.5, -2.0]
(_k, _g), (_nk, _ng) = gated_slopes(*_a), by_nudging(*_a)
_near = lambda p, q: max(abs(i - j) for i, j in zip(p, q)) < 1e-5
assert _near(_g, _ng), f"Nudging gives {[round(v, 3) for v in _ng]} for the gate, you say {[round(v, 3) for v in _g]}. The gate is multiplied by silu(z), and its own input is v."
assert _near(_k, _nk), f"Nudging gives {[round(v, 3) for v in _nk]} for the key, you say {[round(v, 3) for v in _k]}. Three factors: the slope of silu, the open gate u, the input v."
</script>
<div data-hint>For the gate: the other factor times the input, <code>silu(z) * v</code>.</div>
<div data-hint>For the key: <code>(s + z * s * (1 - s)) * u * v</code></div>
</py-cell>

A gate of exactly 0 stops the key from learning, and a key far below zero stops the gate. Random starting weights make both rare.

### Why wide, and why back again?

The block goes from 768 up to 3,072 and down again. Up, because each hidden neuron tests one combination, and there are many to test. Down, because the result must fit back into the [residual stream](#/l/3-transformer/residuals-and-layernorm), where every part adds the same number of numbers. The factor 4 comes from the 2017 paper. We found no derivation for it there. It is a habit that works, and gated models already leave it.

One warning about our hand-made neuron. It fires for "a thing and described" only while the inputs stay in a normal range. A word with 6 for "names a thing" and 0 for "describes" also passes the bar of 3. In a real model the normalisation in front of the block keeps the inputs in range, so that a bar has a meaning.

### What it costs to run

For one token, the plain block multiplies once per weight: with 768 numbers that is 4,718,592 multiplications. Twice as many tokens, twice the work. Attention's table of scores grows with the square of the text. So for short texts the feed-forward blocks dominate the bill, and for very long ones attention does.

Two ideas start from this block. [Mixture of experts](#/l/4-architectures/mixture-of-experts) keeps many feed-forward blocks and uses only a few per token. And since each token is alone here, the work splits easily over a batch.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Ported model is almost right, off in the 4th digit | Exact against approximate GELU | Which one does the original call? |
| Loaded SwiGLU weights, shapes fine, nonsense out | Key and gate matrices swapped (`w1` and `w3`) | They have the same shape. Compare one output with the original program's, on the same input |
| Model trains, but a wider block does not help | The activation is missing | Leave out the biases and flip the sign of the input. If the output only flips its sign too, nothing bends |
| Gated model has half as many weights again as planned | 4 × d neurons with three matrices | Take 2/3, then round |
| Changing one word changes the block's output for another | The block mixes positions: a wrong axis | Feed one word alone and compare |
| Many hidden numbers are 0 for every input | Dead ReLU neurons | Count them over a batch |

### Harder exercises

1. Swap `GATED_KEYS` and `GATES` in Step 3. Predict the change for `cat`, then run it. (`silu(1.93) × 2.04 × 0.25` is about 0.86. The product hides the swap here. For `slept` it changes from 0.03 to about 0.02. Small enough to miss, and in a real model everywhere.)
2. Add a third neuron that writes "is alive" into every word that names a thing.
3. Feed the four words in reversed order. What must be true for the output? Then try the same with an attention head.
4. In `d0-race` add the target `max(a, b)`. Which block should win, and why?

### Interview questions

**What does the feed-forward block do that attention does not?** Attention moves information between tokens, as a weighted average. The block works inside one token and is not linear: it can test a combination of features and write a new one.

**Does it see other tokens?** No. The same weights are applied to every token separately. Whatever it knows about others was brought by attention.

**What is SwiGLU, and what does it cost?** Each hidden neuron has two dot products, one through SiLU, and they are multiplied. That needs three matrices, so the hidden size is cut to about 8/3 of d to keep the number of weights.

**Why GELU and not ReLU?** It is smooth and keeps a small slope for negative scores, so neurons die less easily. In the GLU paper's test the two were nearly equal, 1.679 and 1.677. The gate made the larger difference.

**What happens if you forget the activation?** The two matrices equal one matrix. The block still runs and trains, and its width is wasted.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Attention and the feed-forward block: who does what in a layer?

<div slot="answer">

Attention moves information between words. The feed-forward block reads each word alone, tests combinations with its neurons and writes new facts into it.

</div>
</recall-q>
<recall-q id="r2">

Write the hidden number of one neuron in the plain form and in SwiGLU.

<div slot="answer">

Plain: `act(key · x + bias)`. SwiGLU: `silu(key · x) × (gate · x)`. Then hidden × value is added to the word.

</div>
</recall-q>
<recall-q id="r3">

A model has 576 numbers per token and a gated block. Why 1,536 hidden neurons and not 2,304?

<div slot="answer">

Three matrices instead of two. Two thirds of 4 × 576 is 1,536, which gives the same number of weights as a plain block with 2,304.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="shazeer-glu-2020,hendrycks-gelu-2016,geva-ff-key-value-memories,karpathy-nanogpt-block,vaswani-attention-2017"></res-list>
