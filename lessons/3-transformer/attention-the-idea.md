---
id: 3-transformer/attention-the-idea
title: Attention: every token looks at the others
build: Every word of a sentence collects from the words before it, three ways with one result. A loop, a matrix product, and scores with softmax. The last version is the frame that every GPT uses.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["softmax", "numpy-matmul", "embedding", "next-token-prediction"]
widget: attention-the-idea
sources:
  - Karpathy, Let's build GPT: from scratch, in code, spelled out | https://www.youtube.com/watch?v=kCc8FmEb1nY | 2023-01-17
  - Karpathy, gpt-dev.ipynb, the notebook of that video | https://colab.research.google.com/drive/1JMLa53HDuA-i7ZBmqV7ZnA3c_fvtXnx- | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Bahdanau et al., Neural Machine Translation by Jointly Learning to Align and Translate | https://arxiv.org/abs/1409.0473 | 2014
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
---

This module builds a GPT, piece by piece. This is the piece that gave the famous paper its name.

The problem fits in one sentence. The [bigram model](#/l/2-language-models/bigram-model) guesses the next word from the last word only. After `the tired cat slept` it knows `slept`, and nothing about a cat. So the last word must somehow **collect** what the earlier words know.

You will build three versions of "collect". They look very different and give the same numbers. The third one has a place where a model can say *which* words matter. That place is [[attention]].

### What runs on this page

- **One sentence, four words, three numbers per word.** We invented the numbers, small enough to check on paper. No model made them, and no model runs. A real model works on [tokens](#/l/2-language-models/tokenization-bpe) with hundreds of numbers each. We write "word" because here each word is one token.
- **The code is plain Python, and every result in the text was printed by it.** One cell uses NumPy. The author's machine has no NumPy, so that cell was not run before publishing. It compares itself with the plain version when you run it.

## Predict

Here is the sentence. You may know these rows from [Matrices](#/l/1-neural-networks/matrices).

| Word | names a thing | is alive | describes |
|---|---|---|---|
| `the` | 0 | 0 | 0 |
| `tired` | 0 | 0 | 2 |
| `cat` | 2 | 1 | 0 |
| `slept` | 0 | 1 | 0 |

The simplest way for `slept` to collect: take the average of all four rows, its own included.

<predict-q id="p-avg" kind="number" answer="0.5" tolerance="0.001">

What does `slept` get in the last column, "describes"?

<div slot="reveal">

**0.5.** (0 + 2 + 0 + 0) / 4. The other two columns also give 0.5, so `slept` collects `[0.5, 0.5, 0.5]`.

It now knows that *something* earlier was a thing, was alive, and was described. That is more than nothing. But it is a blur: three equal numbers, and the cat is a quarter of it. The rest of this lesson is about collecting better.

</div>
</predict-q>

## Play

The curves show how much a word takes from each earlier word. Thick means a lot.

1. Leave all scores at 0 and press each word. Where do the shares come from?
2. Go back to **slept**. Raise the score of `cat` step by step. When does the cat fill most of the result?
3. Press **0, 0, 3, 1**, then press **tired**. Why can it not use the high score of `cat`?

<look-back-board id="board"></look-back-board>

The player takes the word and the scores you chose.

<flow-player flow="look-back-row" input-from="#board" title="One word looks back, step by step"></flow-player>

## The idea

### Collecting is a weighted sum

Each word has a vector. "Collect" means: take a part of each vector, and add the parts.

```
slept collects  =  ¼·the  +  ¼·tired  +  ¼·cat  +  ¼·slept        a plain average
slept collects  =  0.04·the + 0.04·tired + 0.81·cat + 0.11·slept  a better mix
```

The four parts are **shares**: none is negative, and they add up to 1. This is a [weighted sum](#/l/1-neural-networks/vectors-and-dot-products~step-4-mix-what-the-words-hand-over), and it is the only thing attention ever does with the words. Everything else decides the shares.

### Only backwards

A GPT predicts the next word at *every* position. At `tired` it must guess `cat`. If `tired` could collect from `cat`, it would be reading the answer. So word t may collect from words 1 to t, and from nothing after it.

The software picture is a log: each entry may read the entries before it, never the later ones.

<predict-q id="i-third" kind="number" answer="0.33" tolerance="0.005">

`cat` is the third word. With a plain average, which share does each word that it can see get? Two decimals.

<div slot="reveal">

**0.33.** It sees `the`, `tired` and itself: three words, one third each. `slept` gets 0.

</div>
</predict-q>

### All words at once

Write the shares of each word as a row. The four rows make a table:

```
            the   tired  cat   slept
the       [  1     0     0     0   ]
tired     [ 1/2   1/2    0     0   ]
cat       [ 1/3   1/3   1/3    0   ]
slept     [ 1/4   1/4   1/4   1/4  ]
```

Now the trick of this lesson. A row of shares, times the table of vectors, is one weighted sum. So **the table of shares @ the table of vectors does it for every word in one matrix product.** The zeros above the diagonal keep the future out.

<figure class="hand-note">
<svg viewBox="0 0 440 232" role="img" aria-label="The table of shares, 4 by 4, times the table of vectors, 4 by 3, gives the collected vectors, 4 by 3. One row of shares makes one row of the result.">
  <text x="22" y="34" font-size="19">shares</text>
  <text x="196" y="34" font-size="19">vectors</text>
  <text x="332" y="34" font-size="19">collected</text>
  <path class="ink" d="M20 48 L124 48 L124 152 L20 152 Z"/>
  <path class="ink" d="M194 48 L262 48 L262 152 L194 152 Z"/>
  <path class="ink" d="M338 48 L406 48 L406 152 L338 152 Z"/>
  <text x="150" y="108" font-size="26">@</text>
  <text x="290" y="108" font-size="26">=</text>
  <path class="ink hl" d="M24 138 L120 138 M342 138 L402 138"/>
  <path class="ink" d="M22 50 L122 150"/>
  <text x="76" y="80" font-size="17" class="soft">zeros</text>
  <text x="42" y="176" font-size="17" class="soft">4 × 4</text>
  <text x="206" y="176" font-size="17" class="soft">4 × 3</text>
  <text x="350" y="176" font-size="17" class="soft">4 × 3</text>
  <text x="20" y="216" font-size="19">one row of shares  →  one word's mix</text>
</svg>
</figure>

## Code along

Four steps. Already loaded: `X` with the four rows, `WORDS`, `transpose`, `matmul`, `softmax_rows`, and `show`, which prints a table with a word before each row.

### Step 1: with a loop

<py-cell id="s1-loop" title="Step 1 · average what came before" uses="attention">
<script type="text/x-python" data-part="starter">
def collect(X):
    """Row t of the result is the average of the rows 0..t of X."""
    out = []
    for t in range(len(X)):
        seen = X[:____]                       # the words that word t may see, itself included
        out.append([sum(column) / len(seen) for column in transpose(seen)])
    return out

show("collected, with a loop", collect(X))
</script>
<script type="text/x-python" data-part="solution">
def collect(X):
    """Row t of the result is the average of the rows 0..t of X."""
    out = []
    for t in range(len(X)):
        seen = X[:t + 1]                      # the words that word t may see, itself included
        out.append([sum(column) / len(seen) for column in transpose(seen)])
    return out

show("collected, with a loop", collect(X))
</script>
<script type="text/x-python" data-part="check">
_c = collect([[6, 0], [0, 2], [3, 4]])
assert _c[0] != [], "The first word sees nothing, not even itself. A slice stops BEFORE its end: X[:t + 1]."
assert _c[0] != [3.0, 2.0], "The first word already sees the whole sentence. It may see only the rows 0..t."
assert _c == [[6, 0], [3, 1], [3, 2]], f"collect([[6, 0], [0, 2], [3, 4]]) should be [[6, 0], [3, 1], [3, 2]]. You returned {_c}."
</script>
<div data-hint>Word 0 sees one row, word 1 sees two rows. How many does word t see?</div>
<div data-hint><code>t + 1</code></div>
</py-cell>

Check the row of `cat` by hand: (0 + 0 + 2) / 3 = 0.67 for "names a thing". And `slept` has its blur, 0.5 three times.

### Step 2: with one matrix product

Build the table of shares from the picture above. The loop over the words disappears into `matmul`.

<py-cell id="s2-matrix" title="Step 2 · the matrix trick" uses="attention" needs="s1-loop">
<script type="text/x-python" data-part="starter">
def look_back(n):
    """An n × n table. Row t: equal shares for the words 0..t, and 0 for later words."""
    return [[____ for j in range(n)] for t in range(n)]

show("shares", look_back(4))
show("collected, with a matrix", matmul(look_back(4), X))
print("same as the loop:", rounded(matmul(look_back(4), X), 9) == rounded(collect(X), 9))
</script>
<script type="text/x-python" data-part="solution">
def look_back(n):
    """An n × n table. Row t: equal shares for the words 0..t, and 0 for later words."""
    return [[1 / (t + 1) if j <= t else 0 for j in range(n)] for t in range(n)]

show("shares", look_back(4))
show("collected, with a matrix", matmul(look_back(4), X))
print("same as the loop:", rounded(matmul(look_back(4), X), 9) == rounded(collect(X), 9))
</script>
<script type="text/x-python" data-part="check">
_l = look_back(3)
assert _l[0][1:] == [0, 0], f"The first row is {_l[0]}. The first word may not take anything from later words: use 0 when j > t."
assert abs(sum(_l[2]) - 1) < 1e-9, f"The last row adds up to {sum(_l[2]):.2f}. Shares must add up to 1, so each of the t + 1 words gets 1 / (t + 1)."
assert _l[1] == [0.5, 0.5, 0], f"Row 1 should be [0.5, 0.5, 0]: two words, half each. Yours is {_l[1]}."
</script>
<div data-hint>Two cases. Is word j already there when word t looks (<code>j &lt;= t</code>), or not?</div>
<div data-hint><code>1 / (t + 1) if j &lt;= t else 0</code></div>
</py-cell>

Same numbers. A graphics card has nothing to loop over now. It does one matrix product, which is what it is built for.

### Step 3: with scores and softmax

In Step 2 you typed the shares. A model cannot type shares that add up to 1, but it can produce **scores**, which may be any number. [Softmax](#/l/0-start/sampling~softmax-scores-become-probabilities) turns scores into shares: `exp` of each, divided by the total.

How do you keep the future out? Give it the score minus infinity, because `exp(−∞)` is exactly 0. Such a rule about who may see what is called a [[mask|attention-mask]].

<py-cell id="s3-softmax" title="Step 3 · scores first, shares second" uses="attention">
<script type="text/x-python" data-part="starter">
def hide_future(scores):
    """Keep the score of word j in row t if t may see j. Otherwise put -INF there."""
    return [[____ for j, s in enumerate(row)] for t, row in enumerate(scores)]

scores = [[0, 0, 0, 0] for _ in range(4)]         # nobody prefers anybody
print(hide_future(scores))
shares = softmax_rows(hide_future(scores))
show("shares", shares)
print("same as step 2:", rounded(shares, 9) == rounded(look_back(4), 9))
</script>
<script type="text/x-python" data-part="solution">
def hide_future(scores):
    """Keep the score of word j in row t if t may see j. Otherwise put -INF there."""
    return [[s if j <= t else -INF for j, s in enumerate(row)] for t, row in enumerate(scores)]

scores = [[0, 0, 0, 0] for _ in range(4)]         # nobody prefers anybody
print(hide_future(scores))
shares = softmax_rows(hide_future(scores))
show("shares", shares)
print("same as step 2:", rounded(shares, 9) == rounded(look_back(4), 9))
</script>
<script type="text/x-python" data-part="check">
_h = hide_future([[5, 6], [7, 8]])
assert _h[0][1] != 0, "You hid the later word with a 0. But exp(0) is 1, so it still gets a share. Use -INF."
assert _h[0][1] != INF, "Plus infinity makes the hidden word the winner. It needs a minus: -INF."
assert _h[0][0] == 5, "A word may see itself. Keep the score when j equals t: j <= t."
assert _h == [[5, -INF], [7, 8]], f"hide_future([[5, 6], [7, 8]]) should be [[5, -inf], [7, 8]]. You returned {_h}."
</script>
<div data-hint>The same two cases as in step 2. Only the values change: the score itself, or <code>-INF</code>.</div>
<div data-hint><code>s if j &lt;= t else -INF</code></div>
</py-cell>

Three ways, one result. All scores were 0, so all visible words got the same share. We gained nothing yet, except this: there are now numbers that somebody can change.

### Step 4: change the scores

`slept` wants to know *who* slept, so `cat` gets a 3 and `slept` itself a 1. That row is given. You write the row of `cat`: a cat wants to know what *describes* it.

<py-cell id="s4-scores" title="Step 4 · somebody cares" uses="attention" needs="s3-softmax">
<script type="text/x-python" data-part="starter">
scores = [[0, 0, 0, 0],
          [0, 0, 0, 0],
          ____,                    # cat: more than 0.9 of its share should go to "tired"
          [0, 0, 3, 1]]            # slept: mostly cat, a little itself

shares = softmax_rows(hide_future(scores))
collected = ____                   # the matrix trick again
show("shares", shares, digits=3)
show("collected", collected)
</script>
<script type="text/x-python" data-part="solution">
scores = [[0, 0, 0, 0],
          [0, 0, 0, 0],
          [0, 4, 0, 0],            # cat: more than 0.9 of its share should go to "tired"
          [0, 0, 3, 1]]            # slept: mostly cat, a little itself

shares = softmax_rows(hide_future(scores))
collected = matmul(shares, X)      # the matrix trick again
show("shares", shares, digits=3)
show("collected", collected)
</script>
<script type="text/x-python" data-part="check">
assert len(scores[2]) == 4, "A row needs one score per word: four numbers."
assert shares[2][1] > shares[2][2], "cat does not look at tired. The order of a row is the, tired, cat, slept: the second number is the score of tired."
assert shares[2][1] > 0.9, f"cat gives tired only {shares[2][1]:.2f}. Raise its score: with 3 against two zeros the share is 0.91."
assert rounded(collected) != rounded(shares), "collected is still the table of shares. Multiply it with the vectors: matmul(shares, X)."
assert len(collected[3]) == 3 and abs(collected[3][0] - 1.62) < 0.01, f"slept should collect about [1.62, 0.92, 0.08]. Yours: {rounded([collected[3]])[0]}. Shares on the left, vectors on the right."
</script>
<div data-hint>Four numbers. The second one belongs to <code>tired</code>. It must be clearly larger than the others, 3 or more.</div>
<div data-hint><code>[0, 4, 0, 0]</code> and <code>matmul(shares, X)</code></div>
</py-cell>

Check the last row on paper. `exp` of 0, 0, 3, 1 is 1, 1, 20.09 and 2.72. The total is 24.80. So `cat` gets 20.09 / 24.80 = **0.81**.

`slept` now collects `[1.62, 0.92, 0.08]` instead of `[0.5, 0.5, 0.5]`: "a thing, and alive". The blur is gone.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 226" role="img" aria-label="Scores, hide the future, softmax, shares, multiply with the vectors. Only the scores are ever chosen.">
  <text x="20" y="34" font-size="22">scores</text>
  <path class="ink hl" d="M18 42 Q52 47 86 41"/>
  <text x="104" y="34" font-size="17" class="soft">← the only choice</text>
  <text x="20" y="80" font-size="20">hide the future: −∞</text>
  <text x="20" y="122" font-size="20">softmax  →  shares</text>
  <text x="20" y="164" font-size="20">shares @ vectors</text>
  <text x="20" y="206" font-size="17" class="soft">this frame never changes</text>
</svg>
</figure>

You typed these scores. In a model nobody does: each word computes them by itself, from its own vector and the other word's vector. How? That is [the next lesson](#/l/3-transformer/self-attention). It ends with exactly this row, 0, 0, 3, 1.

## Break it

<break-it id="b1">

**Experiment 1: hide with a zero.** A colleague finds minus infinity ugly. "A hidden word has no score, so its score is 0." All other scores are 0 too, and softmax follows.

<predict-q id="b1-p" kind="choice">

`the` is the first word and may see only itself. How much of its share goes to words that have not come yet?

- 0%. That is what the zero is for
- 25%
- <span data-correct>75%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 0 is a score like any other" uses="attention">
<script type="text/x-python" data-part="starter">
def hide_with_zero(scores):
    return [[s if j <= t else 0 for j, s in enumerate(row)] for t, row in enumerate(scores)]

scores = [[0, 0, 0, 0] for _ in range(4)]
leaky = softmax_rows(hide_with_zero(scores))
show("shares, hidden with 0", leaky)
print("the first word gives to the future:", sum(leaky[0][1:]))
show("shares, hidden with -INF", softmax_rows(hide_future(scores)))
</script>
</py-cell>

<div slot="why">

**75%.** `exp(0)` is 1, not 0. A score of 0 means "average interest", so all four words get a quarter. The first word now reads three words from the future.

Nothing crashes, and the rows still add up to 1. In training this looks like great news. The model gets good at guessing the next word, because it can see it. The loss falls, and then the model fails when it has to write, where no next word exists. It is a test that can read its own answer key.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a longer text.** `cat` has the score 3 and every other word has 0. In a text of 4 words the cat gets 87% of the share.

<predict-q id="b2-p" kind="choice">

The text now has 1,000 words. The scores stay: 3 for `cat`, 0 for the other 999. What share does `cat` get?

- Still about 87%, because its score did not change
- About 17%
- <span data-correct>About 2%</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one word among many" uses="attention">
<script type="text/x-python" data-part="starter">
for score in (0, 3, 7):
    for n in (4, 100, 1000):
        row = [score] + [0] * (n - 1)              # one word that matters, n - 1 that do not
        print(f"score {score}, {n:5} words: share {softmax(row)[0]:.3f}")
</script>
</py-cell>

<div slot="why">

**About 2%.** `exp(3)` is 20, and it now stands against 999 ones: 20 / 1,019. The boring words win together.

With a score of 7 the cat gets 52% again. So a plain average is hopeless in a long text (0.1% each), and small scores are nearly as bad. A model must be able to give *clearly* higher scores to the words that matter. It can, because each point of score multiplies by 2.72.

Scores that are too large have their own problem, which is the topic of [Scaling and the causal mask](#/l/3-transformer/scaling-and-the-causal-mask).

</div>
</break-it>

## In real models

**The same three versions.** This lesson follows Andrej Karpathy's video *Let's build GPT*. Its chapter for your Step 1 is called "averaging past context with for loops, the weakest form of aggregation". Then comes "the trick in self-attention: matrix multiply as weighted aggregation", and "version 3: adding softmax".

**The frame is still there in the finished model.** This is the written-out attention in his nanoGPT, a small public program that can train and run GPT-2:

```python
att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))      # the scores
att = att.masked_fill(self.bias[:,:,:T,:T] == 0, float('-inf'))      # hide the future
att = F.softmax(att, dim=-1)                                         # shares
y = att @ v                                                          # shares @ vectors
```

Lines 2 to 4 are your Steps 3 and 4. Only line 1 is new, and it belongs to the next lessons. (`self.bias` is a table of ones and zeros with the shape of your `look_back`. It is not the bias of a layer. The comments are ours, and one dropout line between lines 3 and 4 is left out.)

**How big is the table?** nanoGPT's default reads up to 1,024 tokens. That gives 1,024 × 1,024 = 1,048,576 cells, and 524,800 of them are not hidden. Twice the tokens make four times the cells. Each layer has several such tables.

**Not every model hides the future.** A model that writes must. A model that only reads, for example to classify a text, may let every word see the whole sentence. Karpathy's notes say how: "just delete the single line that does masking with `tril`". (`tril` is the function that makes the triangle.)

**Where the idea comes from.** In 2014 translation models squeezed the whole input sentence into one vector of fixed size. Bahdanau, Cho and Bengio called that "a bottleneck" and let the model "(soft-)search for parts of a source sentence that are relevant to predicting a target word". A soft search is a weighted sum with learned shares.

**What to do with this as an engineer**

1. When you read attention code, find the line where rows add up to 1. Before it are scores, after it are shares.
2. Test for leaks. Change the last token: no earlier output may move. Go deeper builds that test.
3. A colourful table of shares shows where a word took from. It is not yet an explanation of the answer. The next lesson shows why.

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="Crossed out: hide a word with score 0. Right: hide it with minus infinity, because exp of 0 is 1 and exp of minus infinity is 0.">
  <text x="16" y="38" font-size="22">hidden word: score 0</text>
  <path class="ink no" d="M10 32 L226 26"/>
  <text x="250" y="38" font-size="19" class="soft">exp(0) = 1</text>
  <text x="16" y="92" font-size="22">hidden word: score −∞</text>
  <path class="ink hl" d="M14 101 Q120 108 232 99"/>
  <text x="250" y="92" font-size="19" class="soft">exp(−∞) = 0</text>
  <text x="16" y="146" font-size="18" class="soft">0 means "average interest", not "nothing"</text>
</svg>
</figure>

## Go deeper

### The same thing in NumPy

Four short lines. `np.tril` keeps the lower triangle of a table and puts 0 above it. `np.where(a, b, c)` picks from `b` where `a` is true, else from `c`.

<py-cell id="d0-numpy" title="Three versions in NumPy" uses="attention" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

x = np.array(X, dtype=float)
n = len(x)
visible = np.tril(np.ones((n, n)))                                # 1 where word t may see word j

by_matrix = (visible / visible.sum(axis=1, keepdims=True)) @ x    # version 2

scores = np.where(visible == 1, 0.0, -np.inf)                     # version 3
powers = np.exp(scores)
by_softmax = (powers / powers.sum(axis=1, keepdims=True)) @ x

print(by_softmax.round(2))
print("versions agree:", np.allclose(by_matrix, by_softmax))
print("same as plain Python:", np.allclose(by_softmax, matmul(look_back(n), X)))
</script>
</py-cell>

`keepdims=True` keeps the totals as a column, so that each row is divided by its own total. Without it NumPy divides each *column* by a total, and nothing complains. It is an easy bug to make in hand-written attention.

This cell was not run on the author's machine (see the top of the page). The last line is there so that you can see for yourself.

### Why softmax, and what a score is worth

Why not divide the scores by their sum? Scores can be negative, and a total can be 0. We need a function that makes every number positive, keeps the order, and can give a hidden word exactly nothing. `exp` does all three.

It also gives scores a clear meaning. Take two words with the scores a and b. Their shares have the ratio

```
exp(a) / exp(b)  =  exp(a − b)
```

So only the *difference* counts. Add 100 to every score of a row and no share moves. One point of difference means 2.72 times the share, two points 7.39 times, three points 20.09 times.

From this follows how much a word needs in a long text. Let one word have the score s and n − 1 others the score 0. It gets half of the share when

```
exp(s)  =  n − 1          so          s  =  log(n − 1)
```

For 1,000 words that is 6.91, which fits the 52% at a score of 7 in Experiment 2. For 100,000 words it is 11.51. The needed score grows slowly, with the [logarithm](#/l/1-neural-networks/logarithms-and-exponents) of the length. That is good news: ten times the text costs only 2.3 more points.

### The plain average has a cheaper way

Your loop in Step 1 adds row 0 again for every word. For n words it adds 1 + 2 + … + n = n(n + 1)/2 rows. For 1,000 words that is 500,500. But each average can reuse the previous total.

<py-cell id="d1-running" title="Exercise · one pass" uses="attention">
<script type="text/x-python" data-part="starter">
def collect_fast(X):
    """The plain average of the rows 0..t for every t, touching each row of X only once."""
    total, out = [0] * len(X[0]), []
    for t, row in enumerate(X):
        total = ____                                  # carry the total along
        out.append([____ for s in total])
    return out

show("one pass", collect_fast(X))
print("rows added, loop in a loop:", sum(t + 1 for t in range(1000)))
print("rows added, one pass:      ", 1000)
</script>
<script type="text/x-python" data-part="solution">
def collect_fast(X):
    """The plain average of the rows 0..t for every t, touching each row of X only once."""
    total, out = [0] * len(X[0]), []
    for t, row in enumerate(X):
        total = [a + b for a, b in zip(total, row)]   # carry the total along
        out.append([s / (t + 1) for s in total])
    return out

show("one pass", collect_fast(X))
print("rows added, loop in a loop:", sum(t + 1 for t in range(1000)))
print("rows added, one pass:      ", 1000)
</script>
<script type="text/x-python" data-part="check">
_f = collect_fast([[6, 0], [0, 2], [3, 4]])
assert len(_f[0]) == 2, "total grew longer. total + row glues two lists together. Add number by number: [a + b for a, b in zip(total, row)]."
assert _f[1] != [6, 2], "These are totals. Divide each by the number of words so far, t + 1."
assert _f == [[6, 0], [3, 1], [3, 2]], f"Expected [[6, 0], [3, 1], [3, 2]]. You returned {_f}."
</script>
<div data-hint>In plain Python <code>+</code> on two lists glues them. You need <code>zip</code>.</div>
<div data-hint><code>[a + b for a, b in zip(total, row)]</code>, then <code>s / (t + 1)</code>.</div>
</py-cell>

1,000 additions instead of 500,500. So why does nobody build attention like this? Because the reuse depends on equal shares. In Step 4 `cat` gives `tired` 0.965, and `slept` gives `tired` 0.04. The mix of one word says nothing about the mix of the next, so nothing can be carried along. Each word needs its own row, and n rows with up to n entries make the famous square.

Some newer designs look for a middle way: shares with enough structure that a running state is possible again. That is [linear attention](#/l/4-architectures/linear-attention), in the next module.

### A test that finds a leak

"No word may see the future" is a property, and you can test it without reading the code. Change one word. See which outputs move.

<py-cell id="d2-leak" title="Exercise · who notices a change?" uses="attention">
<script type="text/x-python" data-part="starter">
def who_notices(mix, X, j):
    """Change word j. Return the positions whose output is different."""
    before = mix(X)
    changed = [____ if i == j else row for i, row in enumerate(X)]       # a different row for word j
    after = mix(changed)
    return [t for t in range(len(X)) if ____]

def good(X):
    return matmul(look_back(len(X)), X)

def leaky(X):
    return matmul(softmax_rows([[0] * len(X) for _ in X]), X)            # nobody hid the future

print("change cat, masked:    ", who_notices(good, X, 2))
print("change cat, not masked:", who_notices(leaky, X, 2))
</script>
<script type="text/x-python" data-part="solution">
def who_notices(mix, X, j):
    """Change word j. Return the positions whose output is different."""
    before = mix(X)
    changed = [[x + 5 for x in row] if i == j else row for i, row in enumerate(X)]       # a different row for word j
    after = mix(changed)
    return [t for t in range(len(X)) if before[t] != after[t]]

def good(X):
    return matmul(look_back(len(X)), X)

def leaky(X):
    return matmul(softmax_rows([[0] * len(X) for _ in X]), X)            # nobody hid the future

print("change cat, masked:    ", who_notices(good, X, 2))
print("change cat, not masked:", who_notices(leaky, X, 2))
</script>
<script type="text/x-python" data-part="check">
_g = who_notices(good, X, 2)
assert _g != [], "Nobody noticed. Is the changed row really different? For example [x + 5 for x in row]."
assert _g != [0, 1], "You returned the positions that stayed the same. Compare with !=."
assert _g == [2, 3], f"With the mask, a change of word 2 may reach the positions 2 and 3 only. You returned {_g}."
assert who_notices(leaky, X, 2) == [0, 1, 2, 3], "Without a mask every position should notice."
assert who_notices(good, X, 0) == [0, 1, 2, 3], "The first word reaches everybody: everyone may look back at it."
</script>
<div data-hint>Any other numbers will do for the changed word: add 5 to each.</div>
<div data-hint><code>before[t] != after[t]</code></div>
</py-cell>

Positions 0 and 1 must not move, and do not. This test works on a finished model too: change the last token and compare all earlier outputs. It would have caught Experiment 1. Use a real difference and, with decimal numbers on a graphics card, a small tolerance.

The same property has a pleasant consequence. When a model writes, a new word is added at the end. The results of all earlier words stay valid, so they can be kept. That is the [[KV cache|kv-cache]].

### One sentence, four exercises

Why compute all four rows, when only the last word predicts something new? In training, every row is used. `the` must predict `tired`, `the tired` must predict `cat`, and so on. A text of 1,024 tokens gives 1,024 training examples in one pass, each with a different length. This only works because no row can see its own answer. So the mask is what makes training on whole texts possible.

When the model writes, only the last row is needed for the next word.

### Shapes in real code

Real code has one more axis. Karpathy writes `B, T, C`: batch, time, channels. B texts are processed together, each with T tokens, each token with C numbers.

```
shares  (T, T)     @   x  (B, T, C)    →   (B, T, C)     the same shares for every text
shares  (B, T, T)  @   x  (B, T, C)    →   (B, T, C)     each text has its own
```

`@` works on the last two axes and repeats over the others. Texts in a batch never see each other. Karpathy's note: they are "processed completely independently and never 'talk' to each other". `softmax(dim=-1)` means "along the last axis", so each *row* adds up to 1.

### What this frame cannot see

Two limits, both easy to check with our numbers.

**Order.** Write the sentence as `tired the cat slept`. With equal shares `slept` still collects `[0.5, 0.5, 0.5]`. A sum does not know in which order its parts came. Karpathy's note says "There is no notion of space". Order has to be put into the vectors themselves, in [Position 1](#/l/3-transformer/positional-encoding).

**Itself.** In Step 4 `cat` gave `tired` 0.965 and kept only 0.018 for itself. So it collected `[0.04, 0.02, 1.93]`: "described as something", and almost nothing about being a cat. A model repairs this by *adding* the collected vector to the word's own: `[2, 1, 0]` + `[0.04, 0.02, 1.93]` = `[2.04, 1.02, 1.93]`, a tired cat. That addition is the [residual connection](#/l/3-transformer/residuals-and-layernorm).

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| The loss is far too good, and the generated text is nonsense | The future is visible | `who_notices` with the last token |
| Shares above the diagonal are small but not 0 | Hidden with 0 or with a small negative number | Print the first row. It must be 1, 0, 0, … |
| Rows do not add up to 1, columns do | Softmax along the wrong axis | Sum each row |
| `nan` in the result | A row where *every* word is hidden: 0 divided by 0 | Look for a row that is all −∞ |
| Rows add up to less than 1 | The mask was multiplied on *after* softmax | Mask first, then softmax |
| Every word collects nearly the same | All scores are close together | Print the scores, not only the shares |

### Harder exercises

1. Write scores that make each word look only at the word before it. (The first word looks at itself.) How large must the score be for a share above 0.99 in our sentence, if all others are 0? (6 is enough, 5 is not.)
2. Give word j in row t the score −(t − j), so older words get less. Which share does `slept` give to `the`? (0.032, because exp(−3) is 0.05 and the total is 1.55.) Why can this recipe never find the cat in a long text?
3. Show on paper that adding the same number to all scores of a row changes no share. What does that say about an attention table of raw scores?
4. Change `hide_future` so that a word sees only itself and the two words before it. Which cells change in our sentence? This is a [sliding window](#/l/4-architectures/sliding-window-and-sparse-attention).

### Interview questions

**What is attention, in one sentence?** Every token takes a weighted sum of vectors of the tokens it may see, with weights that come from scores through softmax.

**Why a matrix product and not a loop?** Each output is a row of weights times the table of vectors. All rows together are one matrix product, and hardware does that in parallel.

**Why minus infinity and not zero?** Softmax takes exp of the score. exp(0) is 1, so a zero still gets a share. Only exp(−∞) is 0, and the other shares then add up to 1 by themselves.

**Why must a GPT not see later tokens in training?** Every position is trained to predict the next token. If it can see that token, it copies it and learns nothing that works when it writes.

**A teammate shows a language model with a suspiciously low loss. What do you test first?** Whether changing the last token changes an earlier output. If it does, the mask is broken.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Three ways to let every word collect from the words before it. Name them.

<div slot="answer">

A loop that averages the rows so far. A table of shares times the table of vectors. Scores, with −∞ for later words, then softmax, then the same product. With equal scores all three give the same numbers.

</div>
</recall-q>
<recall-q id="r2">

Why is a hidden word given the score −∞ and not 0?

<div slot="answer">

exp(0) is 1, so the word would still get a share. exp(−∞) is 0. With zeros everywhere, the first of four words gives 75% to the future.

</div>
</recall-q>
<recall-q id="r3">

How do you test, without reading the code, that no word can see the future?

<div slot="answer">

Change one word and compare the outputs. Only its own position and later ones may move.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-lets-build-gpt,karpathy-gpt-dev-notebook,vaswani-attention-2017"></res-list>
