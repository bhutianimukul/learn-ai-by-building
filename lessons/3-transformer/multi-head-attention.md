---
id: 3-transformer/multi-head-attention
title: Multiple heads
build: Two heads that ask two questions at the same time. You join what they collect, mix it back into one vector, and then get the same numbers from one large matrix, cut in two.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "softmax", "numpy-matmul"]
widget: multi-head-attention
sources:
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Karpathy, ng-video-lecture, gpt.py | https://github.com/karpathy/ng-video-lecture/blob/master/gpt.py | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Clark et al., What Does BERT Look At? | https://arxiv.org/abs/1906.04341 | 2019
  - Michel, Levy and Neubig, Are Sixteen Heads Really Better than One? | https://arxiv.org/abs/1905.10650 | 2019
  - Voita et al., Analyzing Multi-Head Self-Attention | https://arxiv.org/abs/1905.09418 | 2019
---

After `the tired cat slept`, the word `slept` could ask two things. *Who* slept? And *in what state*? Your head from [the last lessons](#/l/3-transformer/scaling-and-the-causal-mask) answers the first. It looks at `cat`.

It cannot answer both in full. A head has one row of shares per word, and the shares add up to 1. What `tired` gets, `cat` loses.

The way out is simple: run several heads side by side. That is [[multi-head attention|multi-head-attention]].

### What runs on this page

- **The same four words and matrices as before, and a second head that we also chose by hand.** Every head divides by √d, as in the last lesson. No language model runs.
- **One exercise in Go deeper trains small heads** from random numbers.
- **The code is plain Python, and every result in the text was printed by it** in a terminal. One cell uses NumPy. The author's machine has no NumPy, so that cell was first run on this page, on 26 December 2026. It gave the same numbers as the plain Python.

## Predict

The value of `cat` is `[4, 0]`: "a thing". The value of `tired` is `[0, 4]`: "a description". One head collects for `slept`. You may choose its four shares freely, but they add up to 1.

<predict-q id="p-both" kind="choice">

What is the best it can bring of both?

- `[4, 4]`
- <span data-correct>`[2, 2]`</span>
- `[4, 0]` and `[0, 4]`, one after the other

<div slot="reveal">

**`[2, 2]`,** with a half for each. Or `[3, 1]`, or `[1, 3]`. Whatever you choose, the two numbers add up to 4 at most, because there is only one whole share to give away.

With two heads each word has two whole shares. Then `[4, 0]` and `[0, 4]` can both arrive.

</div>
</predict-q>

## Play

Two heads, and you choose what each one asks. `slept` is selected.

1. Compare the two pictures. Whom does each head look at?
2. Give head 1 the question **Both at once** and switch head 2 to **Off**. How much of the thing and of the description arrives now?
3. Give both heads the question **Who?**. What did the second head add?

<heads-board id="mboard"></heads-board>

The player uses your word and your two questions.

<flow-player flow="split-attend-join" input-from="#mboard" title="Cut, attend, join"></flow-player>

## The idea

### Attend, join, mix

Three steps, and you know the first one.

1. **Attend.** Each head has its own matrices W_Q, W_K and W_V. It works alone and sees nothing of the other heads.
2. **Join.** Put the results of one word behind each other: `[2.7, 0.32]` and `[0.2, 3.4]` become `[2.7, 0.32, 0.2, 3.4]`. Nothing is added up. The word for this is [[concatenate]].
3. **Mix.** One more learned matrix, W_O (O for output), turns the long row into a vector with the width that a word had at the start.

<figure class="hand-note">
<svg viewBox="0 0 440 232" role="img" aria-label="One word goes into head 1 and head 2. Their results are joined, and the matrix W_O mixes them back to the width of a word.">
  <text x="14" y="104" font-size="20">word</text>
  <path class="ink" d="M62 92 L98 62 M84 62 L100 60 L96 74"/>
  <path class="ink" d="M62 102 L98 132 M96 119 L100 134 L85 132"/>
  <text x="108" y="64" font-size="19">head 1: who?</text>
  <text x="108" y="142" font-size="19">head 2: how?</text>
  <path class="ink" d="M226 60 L262 88 M260 74 L264 90 L249 88"/>
  <path class="ink" d="M226 136 L262 110 M248 110 L264 108 L260 122"/>
  <text x="272" y="104" font-size="19">join</text>
  <path class="ink" d="M314 99 L340 99 M331 93 L342 99 L331 105"/>
  <text x="350" y="104" font-size="19">W_O</text>
  <path class="ink hl" d="M270 113 Q290 119 310 112"/>
  <text x="14" y="186" font-size="18">2 numbers + 2 numbers = 4, then back to 3</text>
  <text x="14" y="214" font-size="17" class="soft">heads work alone. only W_O sees all of them.</text>
</svg>
</figure>

Why back to the old width? Because the next layer expects the same shape as the first. Then you can stack as many layers as you like.

<predict-q id="i-width" kind="number" answer="64">

A model has words with 768 numbers and uses 12 heads. Joined, the heads should give 768 numbers again. How many numbers does each head hand over?

<div slot="reveal">

**64.** 768 / 12. More heads usually do not mean more numbers. They mean *smaller* heads.

</div>
</predict-q>

### Who decides what a head looks for?

Nobody. We wrote "who?" and "how?" into our matrices. In a model all heads start with different random numbers, and training moves each one wherever it helps. In Go deeper you train two heads and see them share the work.

## Code along

Four steps. Loaded: `head(X, WQ, WK, WV, scale=True)`, `matmul`, `transpose`, `show`, `X` and our matrices.

### Step 1: a second head

The second head keeps `WK` and `WV`. Only its questions differ: a living thing now asks for a description. (In a model every head has three matrices of its own.)

<py-cell id="s1-heads" title="Step 1 · two questions" uses="attention">
<script type="text/x-python" data-part="starter">
WQ_HOW = [[0, 0, 0],
          [0, 2, 0]]                                   # is alive -> looks for a description

heads = [(WQ, WK, WV), (WQ_HOW, WK, WV)]
results = [____ for matrices in heads]                 # one (shares, collected) per head, with scale=True

for name, (shares, collected) in zip(("head 1: who?", "head 2: how?"), results):
    show(name + "  shares", shares, digits=3)
    show("collected [a thing, a description]", collected)
</script>
<script type="text/x-python" data-part="solution">
WQ_HOW = [[0, 0, 0],
          [0, 2, 0]]                                   # is alive -> looks for a description

heads = [(WQ, WK, WV), (WQ_HOW, WK, WV)]
results = [head(X, *matrices, scale=True) for matrices in heads]                 # one (shares, collected) per head, with scale=True

for name, (shares, collected) in zip(("head 1: who?", "head 2: how?"), results):
    show(name + "  shares", shares, digits=3)
    show("collected [a thing, a description]", collected)
</script>
<script type="text/x-python" data-part="check">
assert len(results) == 2 and len(results[0]) == 2, "results should hold two pairs (shares, collected). head(...) returns such a pair."
assert results[0] != results[1], "Both heads gave the same result. Each round of the loop must use its own `matrices`."
_c = results[0][0][3][2]
assert abs(_c - 0.81) > 0.005, "The division is missing: slept gives cat 0.81. Add scale=True."
assert abs(_c - 0.674) < 0.001, f"In head 1, slept should give cat 0.674. Yours is {_c:.3f}."
assert abs(results[1][0][3][1] - 0.849) < 0.001, f"In head 2, slept should give tired 0.849. Yours is {results[1][0][3][1]:.3f}."
</script>
<div data-hint><code>matrices</code> holds three things. A star unpacks them: <code>head(X, *matrices, …)</code>.</div>
<div data-hint><code>head(X, *matrices, scale=True)</code></div>
</py-cell>

Compare the last rows. In head 1 `slept` gives `cat` 0.674. In head 2 it gives `tired` 0.849. Now look at `the` and `tired`: both heads do the same there. Two heads need not differ for every word.

### Step 2: join

<py-cell id="s2-join" title="Step 2 · behind each other" uses="attention" needs="s1-heads">
<script type="text/x-python" data-part="starter">
def join(first, second):
    """Row t: what word t collected in the first head, followed by what it collected in the second."""
    return [____ for a, b in zip(first, second)]

joined = join(results[0][1], results[1][1])
show("joined", joined)
</script>
<script type="text/x-python" data-part="solution">
def join(first, second):
    """Row t: what word t collected in the first head, followed by what it collected in the second."""
    return [a + b for a, b in zip(first, second)]

joined = join(results[0][1], results[1][1])
show("joined", joined)
</script>
<script type="text/x-python" data-part="check">
_j = join([[1, 2]], [[3, 4]])
assert _j != [[4, 6]], "You added the numbers. Keep them all: for lists, a + b puts b behind a."
assert _j != [[3, 4, 1, 2]], "The second head came first. The order must stay fixed, or W_O mixes the wrong columns."
assert _j == [[1, 2, 3, 4]], f"join([[1, 2]], [[3, 4]]) should be [[1, 2, 3, 4]]. You returned {_j}."
</script>
<div data-hint><code>a</code> and <code>b</code> are lists. What does <code>+</code> do with two lists?</div>
<div data-hint><code>a + b</code></div>
</py-cell>

`slept` now has `[2.7, 0.32, 0.2, 3.4]`. The first pair says "a thing did it". The second says "it was described". Both are large, and that was impossible with one head.

### Step 3: mix

A word came in with 3 numbers: names a thing, is alive, describes. W_O has the shape (3, 4) and brings the 4 joined numbers back to 3. Ours takes half of the first number and half of the last.

<py-cell id="s3-mix" title="Step 3 · back to the width of a word" uses="attention" needs="s2-join">
<script type="text/x-python" data-part="starter">
W_O = [[0.5, 0, 0, 0],          # names a thing  <- "a thing" of head 1
       [0, 0, 0, 0],            # is alive       <- nobody brings it
       [0, 0, 0, 0.5]]          # describes      <- "a description" of head 2

mixed = matmul(joined, ____)
show("mixed [names a thing, is alive, describes]", mixed)
</script>
<script type="text/x-python" data-part="solution">
W_O = [[0.5, 0, 0, 0],          # names a thing  <- "a thing" of head 1
       [0, 0, 0, 0],            # is alive       <- nobody brings it
       [0, 0, 0, 0.5]]          # describes      <- "a description" of head 2

mixed = matmul(joined, transpose(W_O))
show("mixed [names a thing, is alive, describes]", mixed)
</script>
<script type="text/x-python" data-part="check">
assert len(mixed) == 4 and len(mixed[0]) == 3, f"mixed should have 4 rows with 3 numbers. Yours: {len(mixed)} rows with {len(mixed[0])}."
assert rounded(mixed)[3] == [1.35, 0, 1.7], f"slept should become [1.35, 0, 1.7]. Yours: {rounded(mixed)[3]}."
</script>
<div data-hint>An error about <code>zip()</code> means that the sizes do not fit. W_O has the shape (out, in), like all matrices here.</div>
<div data-hint><code>transpose(W_O)</code></div>
</py-cell>

`slept` leaves the layer as `[1.35, 0, 1.7]`. Same width as at the start, and one vector now carries both answers.

### Step 4: one matrix, cut

Two heads mean six small matrix products. Real code does it with three large ones. It stacks the W_Q of all heads into one tall matrix, multiplies once, and *cuts the result* into heads.

<py-cell id="s4-cut" title="Step 4 · multiply once, then cut" uses="attention" needs="s3-mix">
<script type="text/x-python" data-part="starter">
def cut(table, h):
    """One wide table into h narrow ones. Each keeps all words and takes its own columns."""
    size = len(table[0]) // h
    return [[____ for row in table] for i in range(h)]

big_q, big_k, big_v = WQ + WQ_HOW, WK + WK, WV + WV           # both heads' matrices, stacked: (4, 3)
print("long query of slept:", matmul(X, transpose(big_q))[3])

def attend(Q, K, V):
    """One head, from finished queries, keys and values: divide, hide, softmax, collect."""
    root = len(K[0]) ** 0.5
    scores = [[s / root for s in row] for row in matmul(Q, transpose(K))]
    return matmul(softmax_rows(hide_future(scores)), V)

Qs, Ks, Vs = (cut(matmul(X, transpose(big)), 2) for big in (big_q, big_k, big_v))
fast = join(attend(Qs[0], Ks[0], Vs[0]), attend(Qs[1], Ks[1], Vs[1]))
print("same as before:", rounded(fast, 9) == rounded(joined, 9))
</script>
<script type="text/x-python" data-part="solution">
def cut(table, h):
    """One wide table into h narrow ones. Each keeps all words and takes its own columns."""
    size = len(table[0]) // h
    return [[row[i * size:(i + 1) * size] for row in table] for i in range(h)]

big_q, big_k, big_v = WQ + WQ_HOW, WK + WK, WV + WV           # both heads' matrices, stacked: (4, 3)
print("long query of slept:", matmul(X, transpose(big_q))[3])

def attend(Q, K, V):
    """One head, from finished queries, keys and values: divide, hide, softmax, collect."""
    root = len(K[0]) ** 0.5
    scores = [[s / root for s in row] for row in matmul(Q, transpose(K))]
    return matmul(softmax_rows(hide_future(scores)), V)

Qs, Ks, Vs = (cut(matmul(X, transpose(big)), 2) for big in (big_q, big_k, big_v))
fast = join(attend(Qs[0], Ks[0], Vs[0]), attend(Qs[1], Ks[1], Vs[1]))
print("same as before:", rounded(fast, 9) == rounded(joined, 9))
</script>
<script type="text/x-python" data-part="check">
_t = cut([[1, 2, 3, 4], [5, 6, 7, 8]], 2)
assert _t[0] != _t[1], "Both heads got the same columns. The start of the slice must depend on i."
assert _t[1] != [[2, 3], [6, 7]], "The pieces overlap. Head i starts at column i * size."
assert _t == [[[1, 2], [5, 6]], [[3, 4], [7, 8]]], f"cut([[1, 2, 3, 4], [5, 6, 7, 8]], 2) should be [[[1, 2], [5, 6]], [[3, 4], [7, 8]]]. Yours: {_t}."
assert rounded(fast, 9) == rounded(joined, 9), "The result differs from the two separate heads."
</script>
<div data-hint>Head 0 takes the columns 0 to size, head 1 the next <code>size</code> columns.</div>
<div data-hint><code>row[i * size:(i + 1) * size]</code></div>
</py-cell>

The long query of `slept` is `[1, 0, 0, 2]`: two questions in one row. Cut in the middle, and you have `[1, 0]` for head 1 and `[0, 2]` for head 2.

So "12 heads" is not 12 programs. It is one layer whose numbers are read in 12 groups.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 170" role="img" aria-label="The long query 1 0 0 2 is cut in the middle: 1 0 goes to head 1, 0 2 goes to head 2.">
  <text x="20" y="36" font-size="22">[ 1   0   0   2 ]</text>
  <path class="ink hl" d="M88 12 L86 50"/>
  <text x="20" y="92" font-size="20">[1, 0]  →  head 1</text>
  <text x="20" y="126" font-size="20">[0, 2]  →  head 2</text>
  <text x="20" y="158" font-size="17" class="soft">one product, two questions</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the wrong cut.** The table has 4 words with 4 numbers. Two heads need 2 tables of 4 words with 2 numbers. A colleague writes all 16 numbers in one line and fills the two new tables from it, from left to right. At the end the same trick puts everything back. All shapes are right.

Now we change the word `tired` and look who gets another result. With the right cut these are `tired`, `cat` and `slept`: everyone who may look back at it.

<predict-q id="b1-p" kind="choice">

Who notices with the wrong cut?

- The same three. The numbers are all still there
- All four words
- <span data-correct>Only `tired` itself</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · right shapes, wrong numbers" uses="attention" needs="s4-cut">
<script type="text/x-python" data-part="starter">
def wrong_cut(table, h):
    n, size = len(table), len(table[0]) // h
    line = [x for row in table for x in row]                              # all numbers in one line
    return [[line[(i * n + t) * size:(i * n + t + 1) * size] for t in range(n)] for i in range(h)]

def wrong_join(first, second):
    line = [x for row in first + second for x in row]
    return [line[t * 4:(t + 1) * 4] for t in range(len(first))]

def two_heads(X, cut, join):
    Qs, Ks, Vs = (cut(matmul(X, transpose(big)), 2) for big in (big_q, big_k, big_v))
    return join(attend(Qs[0], Ks[0], Vs[0]), attend(Qs[1], Ks[1], Vs[1]))

print("head 1 gets:", wrong_cut([["the", "the", "the", "the"], ["tired"] * 4, ["cat"] * 4, ["slept"] * 4], 2)[0])

changed = [[x + 5 for x in row] if word == "tired" else row for word, row in zip(WORDS, X)]
for name, c, j in (("right cut", cut, join), ("wrong cut", wrong_cut, wrong_join)):
    before, after = two_heads(X, c, j), two_heads(changed, c, j)
    print(name, "- who notices:", [w for w, a, b in zip(WORDS, before, after) if a != b])
</script>
</py-cell>

<div slot="why">

**Only `tired`.** Look at what head 1 gets: `the`, `the`, `tired`, `tired`. It never sees `cat` or `slept`. The wrong cut did not give each head some *columns* of all words. It gave each head some of the *words*. The first head reads the first half of the text, the second head the second half.

In PyTorch this is `x.view(B, h, T, size)`. The right version is `x.view(B, T, h, size).transpose(1, 2)`: first cut each row, then bring the heads to the front. Both give the same shape. Our leak test from [the first lesson](#/l/3-transformer/attention-the-idea~a-test-that-finds-a-leak) (change one word, see which positions get another result) finds it, read the other way round: who *should* notice, and does not?

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one head, both questions.** Save a head. Add the two query matrices, so that `slept` asks for a living thing *and* a description: `[1, 2]`. Then make this query 10 times stronger, so that it is really heard.

<predict-q id="b2-p" kind="choice">

What does `slept` collect with the query that is 10 times stronger?

- Much of both
- <span data-correct>Only the description</span>
- About `[2, 2]`

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two questions in one" uses="attention">
<script type="text/x-python" data-part="starter">
both = [[-1, 1, 1],                 # W_Q of head 1 ...
        [1, 2, 0]]                  # ... plus W_Q of head 2
for strength in (1, 10):
    wq = [[strength * x for x in row] for row in both]
    shares, collected = head(X, wq, WK, WV, scale=True)
    print(f"{strength:2} times: shares {rounded([shares[3]])[0]}  collected {rounded([collected[3]])[0]}")
</script>
</py-cell>

<div slot="why">

**`[0, 4]`. The cat is gone.** Before that it was `[1.18, 2.39]`: some of both, neither in full.

`tired` has the score 4 and `cat` the score 3. Softmax sees only the differences, and ten times stronger scores make the difference ten times larger. So asking louder does not bring both. It brings a decision.

Two heads brought `[2.7, …]` and `[…, 3.4]`. The paper puts it in one sentence: "With a single attention head, averaging inhibits this."

</div>
</break-it>

## In real models

**The paper.**

$$\text{MultiHead}(Q, K, V) = \text{Concat}(\text{head}_1, \ldots, \text{head}_h)\,W^O$$

`Concat` is your `join`. The model has 512 numbers per word and h = 8 heads with 64 numbers each. In its experiments one head was 0.9 BLEU worse than the best setting (BLEU is a score for translations, up to 100), and "quality also drops off with too many heads".

**The code.** Karpathy's teaching version is your Steps 1 to 3, a list of heads:

```python
out = torch.cat([h(x) for h in self.heads], dim=-1)
out = self.dropout(self.proj(out))                    # proj is W_O
```

His nanoGPT is your Step 4:

```python
q, k, v  = self.c_attn(x).split(self.n_embd, dim=2)                  # one matrix for all q, k, v
k = k.view(B, T, self.n_head, C // self.n_head).transpose(1, 2)      # (B, nh, T, hs), the cut
...
y = y.transpose(1, 2).contiguous().view(B, T, C)                     # the join
y = self.resid_dropout(self.c_proj(y))                               # W_O
```

(`B` is the number of texts, `T` the tokens, `C` the numbers per token. Dropout is [switching off numbers at random](#/l/1-neural-networks/regularisation-and-dropout) in training.)

**What it costs.** With 768 numbers per token and 12 heads, queries, keys and values take 3 × 768 × 768 = 1,769,472 numbers, and W_O another 589,824. Together 2,359,296 (without the small bias). With 1 head or with 24 heads these counts are the same, because the heads only cut the same matrices differently. What grows is the number of score tables: 12 instead of 1 for each layer.

**Do heads really specialise?** Some do. Clark and others looked at BERT, a model that reads whole sentences, with 12 layers of 12 heads. In one head, direct objects look at their verb, right in 86.8% of the cases. In another, words like "the" look at their noun, in 94.3%. Nobody trained them for grammar. But other heads mostly look at a separator token. The authors take that for "a sort of no-op": the head has nothing to do there.

**And are all of them needed?** Often not, once the model is trained. In a translation model, Voita and others removed 38 of 48 encoder heads and lost only 0.15 BLEU. Michel and others found that "a large percentage of attention heads can be removed at test time without significantly impacting performance".

**What to do with this as an engineer**

1. The width must be divisible by the number of heads. nanoGPT asserts this when the layer is created. Do the same.
2. After every reshape, test with words you can recognise, not only with shapes.
3. Do not name a head after one picture. Test the name on many sentences, and check what happens when the head is off.

<figure class="hand-note">
<svg viewBox="0 0 440 204" role="img" aria-label="Crossed out: view as heads, text, size. Right: view as text, heads, size, then swap. Same shape, but the wrong one gives each head only a part of the words.">
  <text x="14" y="38" font-size="20">view(B, h, T, size)</text>
  <path class="ink no" d="M8 33 L196 26"/>
  <text x="222" y="38" font-size="17" class="soft">each head: some words</text>
  <text x="14" y="88" font-size="20">view(B, T, h, size).transpose(1, 2)</text>
  <path class="ink hl" d="M12 98 Q160 105 318 96"/>
  <text x="14" y="122" font-size="17" class="soft">each head: all words, some columns</text>
  <text x="14" y="166" font-size="19">same shape. no error.</text>
  <text x="14" y="192" font-size="17" class="soft">change one word: does everybody after it notice?</text>
</svg>
</figure>

## Go deeper

### The cut in NumPy

Real code keeps all heads in one array with the shape (heads, words, size). `@` then works on the last two directions and treats the heads as separate tables. So one line computes all score tables.

<py-cell id="g1-numpy" title="All heads in one array" uses="attention" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def np_multi_head(x, big_q, big_k, big_v, h):
    n = len(x)
    q, k, v = (x @ big.T for big in (big_q, big_k, big_v))                       # (n, h * size) each
    q, k, v = (a.reshape(n, h, -1).transpose(1, 0, 2) for a in (q, k, v))        # (h, n, size): the cut
    scores = q @ k.transpose(0, 2, 1) / np.sqrt(k.shape[-1])                     # (h, n, n)
    scores = np.where(np.tril(np.ones((n, n))) == 1, scores, -np.inf)            # one mask for all heads
    powers = np.exp(scores)
    shares = powers / powers.sum(axis=-1, keepdims=True)
    return shares, (shares @ v).transpose(1, 0, 2).reshape(n, -1)                # the join

HOW = [[0, 0, 0], [0, 2, 0]]
big = [np.array(m, dtype=float) for m in (WQ + HOW, WK + WK, WV + WV)]
shares, joined = np_multi_head(np.array(X, dtype=float), *big, h=2)
print("shares:", shares.shape)
print(joined.round(2))

plain = [head(X, wq, WK, WV, scale=True)[1] for wq in (WQ, HOW)]
print("same as plain Python:", np.allclose(joined, [a + b for a, b in zip(*plain)]))
</script>
</py-cell>

Read the two reshapes together. The cut is `reshape`, then `transpose`. The join is the same backwards: `transpose`, then `reshape`. Leave out either transpose, and you have Experiment 1.

### W_O gives each head its own voice

W_O has the shape (width, h × size). Look at it as h blocks side by side, one per head. Then the product falls apart into a sum:

```
W_O @ [out₁, out₂]  =  W_O₁ @ out₁  +  W_O₂ @ out₂
```

In our Step 3, for `slept`:

```
from head 1:   0.5 × 2.7  →  [1.35, 0, 0  ]
from head 2:   0.5 × 3.4  →  [0,    0, 1.7]
sum                          [1.35, 0, 1.7]
```

So "join, then mix" is the same as "each head writes into the word's vector through its own small matrix, and the writings add up". This view helps when you study a trained model: you can compute what *one* head added to the vector, and switch only that off.

It also shows why plain adding, without W_O, is worse. If you add `[2.7, 0.32]` and `[0.2, 3.4]` directly, both heads write into the same places. Swap the two heads, and the sum is the same: nobody can tell who said what. With W_O each head can choose its places.

### Switch one head off

To ask what a head does, set its output to zero and see which words change. Such a test is called an [[ablation]].

<py-cell id="d1-without" title="Exercise · who needs head 1?" uses="attention">
<script type="text/x-python" data-part="starter">
W_O = [[0.5, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0.5]]
outs = [head(X, wq, WK, WV, scale=True)[1] for wq in (WQ, [[0, 0, 0], [0, 2, 0]])]

def layer(outs):
    return matmul([a + b for a, b in zip(*outs)], transpose(W_O))

def without(h):
    """The layer's result when head h hands over only zeros."""
    return layer([[[____ for x in row] for row in out] for i, out in enumerate(outs)])

full = layer(outs)
for h in (0, 1):
    change = [round(sum(abs(a - b) for a, b in zip(r, s)), 2) for r, s in zip(full, without(h))]
    print(f"without head {h + 1}, change per word:", dict(zip(WORDS, change)))
</script>
<script type="text/x-python" data-part="solution">
W_O = [[0.5, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0.5]]
outs = [head(X, wq, WK, WV, scale=True)[1] for wq in (WQ, [[0, 0, 0], [0, 2, 0]])]

def layer(outs):
    return matmul([a + b for a, b in zip(*outs)], transpose(W_O))

def without(h):
    """The layer's result when head h hands over only zeros."""
    return layer([[[0 if i == h else x for x in row] for row in out] for i, out in enumerate(outs)])

full = layer(outs)
for h in (0, 1):
    change = [round(sum(abs(a - b) for a, b in zip(r, s)), 2) for r, s in zip(full, without(h))]
    print(f"without head {h + 1}, change per word:", dict(zip(WORDS, change)))
</script>
<script type="text/x-python" data-part="check">
assert without(0) != full, "Nothing changed. Head h must hand over zeros: 0 if i == h."
assert rounded(without(0))[3] != [1.35, 0, 0], "You switched off the other head. Zeros when i == h, the old number otherwise."
assert rounded(without(0))[3] == [0, 0, 1.7], f"Without head 1, slept should become [0, 0, 1.7]. Yours: {rounded(without(0))[3]}."
</script>
<div data-hint><code>i</code> is the number of the head in the loop, <code>h</code> the one to switch off.</div>
<div data-hint><code>0 if i == h else x</code></div>
</py-cell>

Without head 1, `slept` changes by 1.35 and `cat` by 0.01. If you had tested only on `cat`, you would call the head useless. **Whether a head matters depends on the words you test with.**

Look closer at `cat`. In head 1 it collects `[0.03, 3.75]`: it did find `tired`. But our W_O takes only "a thing" from head 1, so that finding never reaches the result. A picture of head 1's shares would show a strong line from `cat` to `tired`, and it has no effect at all.

A second warning: when two heads do the same work, removing one may change little, because the other still does it. So "removing it does nothing" does not prove that a head does nothing.

### Two heads share the work

Now without hand-made matrices. The task: the last word should receive `[4, 4]`, the whole cat *and* the whole tiredness. The outputs of the heads are added. (That is a fixed W_O, so that only queries and keys must learn. We also leave out the division: with 2 numbers per key it matters little.) Training is the nudging of the self-attention lesson.

What can one head reach at best? `[2, 2]`, as in Predict. It misses by 2 twice, and 2² + 2² is 8.

<py-cell id="d2-learn" title="Exercise · one head against two" uses="attention">
<script type="text/x-python" data-part="starter">
the, tired, cat, slept = X
TEXTS = [[the, tired, cat, slept], [tired, the, cat, slept], [cat, tired, the, slept]]

def ask(text, wq, wk):
    """The last word asks. Returns its shares and what it collects."""
    q = [dot(row, text[-1]) for row in wq]
    shares = softmax([dot(q, [dot(row, x) for row in wk]) for x in text])
    return shares, matmul([shares], matmul(text, transpose(WV)))[0]

def loss(heads):
    """The average squared distance from [4, 4]."""
    total = 0
    for text in TEXTS:
        thing, description = (sum(column) for column in zip(*[ask(text, *h)[1] for h in heads]))
        total += ____
    return total / len(TEXTS)

def learn(n, seed, steps=60, rate=0.03, eps=1e-4):
    rng = new_rng(seed)
    heads = [(random_matrix(2, 3, rng, 0.3), random_matrix(2, 3, rng, 0.3)) for _ in range(n)]
    cells = [(row, j) for h in heads for M in h for row in M for j in range(3)]
    for _ in range(steps):
        base, slopes = loss(heads), []
        for row, j in cells:
            row[j] += eps
            slopes.append((loss(heads) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] ____                                      # one small step downhill
    return heads

print("shares of slept, in the order", WORDS)
for n, seed in ((1, 1), (2, 1), (2, 2)):
    heads = learn(n, seed)
    print(f"{n} head(s), seed {seed}: loss {loss(heads):.2f}", *rounded([ask(TEXTS[0], *h)[0] for h in heads]))
</script>
<script type="text/x-python" data-part="solution">
the, tired, cat, slept = X
TEXTS = [[the, tired, cat, slept], [tired, the, cat, slept], [cat, tired, the, slept]]

def ask(text, wq, wk):
    """The last word asks. Returns its shares and what it collects."""
    q = [dot(row, text[-1]) for row in wq]
    shares = softmax([dot(q, [dot(row, x) for row in wk]) for x in text])
    return shares, matmul([shares], matmul(text, transpose(WV)))[0]

def loss(heads):
    """The average squared distance from [4, 4]."""
    total = 0
    for text in TEXTS:
        thing, description = (sum(column) for column in zip(*[ask(text, *h)[1] for h in heads]))
        total += (thing - 4) ** 2 + (description - 4) ** 2
    return total / len(TEXTS)

def learn(n, seed, steps=60, rate=0.03, eps=1e-4):
    rng = new_rng(seed)
    heads = [(random_matrix(2, 3, rng, 0.3), random_matrix(2, 3, rng, 0.3)) for _ in range(n)]
    cells = [(row, j) for h in heads for M in h for row in M for j in range(3)]
    for _ in range(steps):
        base, slopes = loss(heads), []
        for row, j in cells:
            row[j] += eps
            slopes.append((loss(heads) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] -= rate * slope                                      # one small step downhill
    return heads

print("shares of slept, in the order", WORDS)
for n, seed in ((1, 1), (2, 1), (2, 2)):
    heads = learn(n, seed)
    print(f"{n} head(s), seed {seed}: loss {loss(heads):.2f}", *rounded([ask(TEXTS[0], *h)[0] for h in heads]))
</script>
<script type="text/x-python" data-part="check">
_zero = [([[0] * 3] * 2, [[0] * 3] * 2)]
assert abs(loss(_zero) - 18) < 0.01, f"A head that asks nothing collects [1, 1], so the loss should be 3² + 3² = 18. Yours is {loss(_zero):.2f}. Both numbers should reach 4."
assert loss(heads) < 0.2, f"Two heads ended at the loss {loss(heads):.2f}. Go against the slope: -= rate * slope."
</script>
<div data-hint>Two misses, each squared: <code>thing - 4</code> and <code>description - 4</code>.</div>
<div data-hint><code>(thing - 4) ** 2 + (description - 4) ** 2</code> and <code>-= rate * slope</code></div>
</py-cell>

One head stops at 8.58, close to its limit of 8. It gives `tired` 0.61 and `cat` 0.38. Two heads reach 0.04 and 0.05. One of them looks at `cat`, the other at `tired`. Nobody assigned these jobs. Dividing the work was the way down.

Compare the two seeds. With seed 1 the *first* head took `tired`. With seed 2 it took `cat`. **The number of a head means nothing.** If you read "head 5 finds the subject" about one model, it says nothing about head 5 of another, not even of the same model trained again.

Our heads started with different random numbers. Two heads that start equal and are added up get equal slopes, so they would stay equal for ever: two heads for the price of one idea. You know this from [weight initialisation](#/l/1-neural-networks/weight-initialisation).

### How many heads?

With a fixed width, more heads are smaller heads. Few heads mean long queries, which can compare finely, but few looks per word. Many heads mean many looks with short queries. The paper tried 1, 4, 8, 16 and 32 heads on one translation task and got 24.9, 25.5, 25.8, 25.8 and 25.4 BLEU. So 8 and 16 were equally good there. It is a number to test, not a law.

For a model that you use, the two questions have different answers. How many heads it *has* is a setting of the model (`n_head` in nanoGPT). How many it *needs* for your task you find by switching heads off and measuring on your own test texts.

The work for the scores hardly depends on it. n words, h heads and `size` numbers take n × n × size × h multiplications, and size × h is the width. The paper says the same: the cost "is similar to that of single-head attention with full dimensionality". Only the memory for the score tables grows with h: at 1,024 tokens, 12 tables have 12,582,912 cells.

While a model writes, it stores keys and values of all heads for every earlier token. This store grows with the text. One way to make it smaller is to let several heads share one set of keys and values: [grouped-query attention](#/l/4-architectures/grouped-query-attention).

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Shapes fine, later words ignore some earlier ones | `view(B, h, T, size)` instead of cut and transpose | Change one word. Who notices? |
| Error in `view`, or a width that does not come back | Width not divisible by the number of heads | Assert `width % h == 0` |
| Scores divided too strongly | √ of the full width instead of √ of one head's size | It is `k.shape[-1]` *after* the cut |
| Trained weights load, result is wrong | Other order of heads, or q, k and v stacked differently | Compare one head's shares with the original program |
| Two heads always do the same | They started with equal numbers | Print the difference of their matrices |
| One leaky head | The mask was applied to one table only | The mask must reach all h tables |

### Harder exercises

1. Remove W_O and add the two outputs instead. Swap the heads. What changes? (Nothing. With `join` and W_O the swap is visible.)
2. Give head 2 its own `WV` that hands over only one number per word. Which shapes change? (Joined rows have 3 numbers, and W_O becomes 3 × 3.)
3. Train *three* heads on the task of the last exercise. Predict what the third one does, then print its shares.
4. Write `multi_head(X, big_q, big_k, big_v, W_O, h)` for any h, and test it with h = 1 against `head`.

### Interview questions

**Why several heads instead of one wide one?** One head has one set of shares per token, and they add up to 1. If a token needs two things from two places, one head must blend them. Several heads give several independent sets of shares, at about the same cost.

**What does the output matrix do?** It mixes the joined results of all heads back to the model's width. Read as blocks, it gives every head its own small matrix for writing into the token's vector.

**Do more heads mean more parameters?** Not with a fixed width. The heads cut the same matrices into more pieces. The number of score tables grows.

**How do you turn (B, T, C) into heads?** View as (B, T, h, C/h), then swap T and h. Viewing directly as (B, h, T, C/h) has the same shape and gives each head a different part of the text.

**You remove a head and the score does not change. Is it useless?** Not necessarily. The test texts may not need it, or another head does the same work. I would test on inputs where it is active, and remove groups of heads together.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why can one head not bring all of `cat` and all of `tired`?

<div slot="answer">

Its shares for one word add up to 1. What one word gets, the other loses. Two heads have two separate rows of shares.

</div>
</recall-q>
<recall-q id="r2">

Name the three steps of multi-head attention.

<div slot="answer">

Each head attends with its own matrices. Join the results of each word. Mix them with W_O back to the width of a word.

</div>
</recall-q>
<recall-q id="r3">

Which reshape gives each head only a part of the text, and how do you find out?

<div slot="answer">

Viewing as (heads, words, size) directly. Right: (words, heads, size), then swap. Change one word and see whether all later words notice.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vaswani-attention-2017,clark-what-does-bert-look-at,michel-sixteen-heads,karpathy-lets-build-gpt"></res-list>
