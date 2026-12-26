---
id: 3-transformer/self-attention
title: Self-attention: queries, keys and values
build: One attention head. Every word makes a query, a key and a value from its own vector, and the scores you typed by hand in the last lesson come out by themselves.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "softmax", "numpy-matmul", "slope-by-nudging"]
widget: self-attention
sources:
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Karpathy, gpt-dev.ipynb, the notebook of Let's build GPT | https://colab.research.google.com/drive/1JMLa53HDuA-i7ZBmqV7ZnA3c_fvtXnx- | opened 2026-12-26
  - Karpathy, ng-video-lecture, gpt.py | https://github.com/karpathy/ng-video-lecture/blob/master/gpt.py | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

In [the last lesson](#/l/3-transformer/attention-the-idea) every word collected from the words before it. Scores decided how much. And you typed the scores yourself: 0, 0, 3, 1 for `slept`.

That works for one sentence. A model reads millions of sentences it has never seen, so it cannot store scores. It must **compute** them, from the words that happen to be there.

Here is how. Each word asks a question. Each word also wears a label. If a label fits a question, the score is high. The question is called the [[query]], the label is the [[key]], and what is handed over is the [[value]]. You used all three in [Vectors and dot products](#/l/1-neural-networks/vectors-and-dot-products), where they fell from the sky. Today you build the machine that makes them.

### What runs on this page

- **The same four words with the same invented numbers.** We also chose the three matrices by hand, so that every result can be checked on paper. No model made them, and no model runs. One exercise in Go deeper *trains* two small matrices from random numbers.
- **The code is plain Python, and every result in the text was printed by it.** One cell uses NumPy. The author's machine has no NumPy, so that cell was not run before publishing. It compares itself with your plain version when you run it.

## Predict

`slept` looks for a living thing. In a small code with two numbers, `[a living thing, a description]`, its query is `[1, 0]`.

The words offer these keys:

| Word | key |
|---|---|
| `the` | `[0, 0]` |
| `tired` | `[0, 2]` |
| `cat` | `[3, 0]` |
| `slept` | `[1, 0]` |

The score is the [dot product](#/l/1-neural-networks/vectors-and-dot-products) of query and key: multiply matching positions, then add.

<predict-q id="p-score" kind="number" answer="3">

Which score does `cat` get from `slept`?

<div slot="reveal">

**3.** 1 × 3 + 0 × 0. The others get 0, 0 and 1. So the row is 0, 0, 3, 1: exactly the scores you typed by hand last time.

Nobody typed them now. They came from two lists of numbers that met.

</div>
</predict-q>

## Play

This is a complete head. You can turn the six numbers that make the queries.

1. Press each word. What does each one ask, and whom does it find?
2. Press **Ask nothing**. Which lesson does this take you back to?
3. Press **Our queries**, choose **slept**, and change the middle number of the first row from 1 to −1. Why does the cat lose?

<head-board id="hboard"></head-board>

The player follows the word you chose, with your matrix.

<flow-player flow="one-word-asks" input-from="#hboard" title="One word asks the others"></flow-player>

## The idea

### Three matrices, three roles

A word has one vector, but it plays three roles. It asks. It is found by others. It hands something over. So we make three small vectors from the one, each with its own [matrix](#/l/1-neural-networks/matrices):

```
query  =  W_Q × vector      what am I looking for?
key    =  W_K × vector      what can I be found by?
value  =  W_V × vector      what do I hand over?
```

Take `slept`, with the vector `[0, 1, 0]`. Our `W_Q` is `[[-1, 1, 1], [1, 0, 0]]`:

```
[-1, 1, 1] · [0, 1, 0]  =  1
[ 1, 0, 0] · [0, 1, 0]  =  0        →   query [1, 0]
```

The three matrices are the same for every word and every sentence. They are the [parameters](#/l/0-start/run-a-tiny-model) of the head: training sets them once. The queries, keys and values are new for each text.

<figure class="hand-note">
<svg viewBox="0 0 440 236" role="img" aria-label="One vector goes through three matrices. The query asks, the key is found, the value is handed over.">
  <text x="14" y="122" font-size="21">vector</text>
  <path class="ink" d="M80 108 L142 50 M128 53 L144 48 L140 64"/>
  <path class="ink" d="M84 116 L142 116 M131 109 L144 116 L131 123"/>
  <path class="ink" d="M80 126 L142 184 M140 170 L144 186 L128 181"/>
  <text x="152" y="50" font-size="20">W_Q → query</text>
  <text x="152" y="122" font-size="20">W_K → key</text>
  <text x="152" y="194" font-size="20">W_V → value</text>
  <path class="ink hl" d="M276 44 Q316 80 268 112"/>
  <text x="306" y="74" font-size="17">these two meet:</text>
  <text x="306" y="96" font-size="17">the score</text>
  <text x="276" y="194" font-size="17">what arrives</text>
  <text x="14" y="226" font-size="16" class="soft">matrices: learned once. vectors: new for each text.</text>
</svg>
</figure>

### Like a dictionary, but softer

In Python, `d[key]` finds the entry whose key is *equal* to what you ask, and returns its value. Attention compares the query with *every* key and returns a mix of *all* values, more from the keys that fit better. So it never raises a `KeyError`.

The comparison stops here: nobody wrote the keys. Training finds keys and queries that are useful together.

<predict-q id="i-value" kind="choice">

You double the *value* of `cat`. What changes for `slept`?

- It looks at `cat` more
- <span data-correct>It looks at `cat` as much as before, and receives more from it</span>
- Nothing

<div slot="reveal">

The shares come from queries and keys only. The value enters after that. "How much do I listen to you" and "what do you say" are separate.

</div>
</predict-q>

### Why "self"?

Because queries, keys and values all come from the same sentence. The sentence looks at itself. There is a variant in which they do not, and you will meet it in Go deeper.

## Code along

Four steps, then the same in NumPy. Already loaded: `X`, `WORDS`, the matrices `WQ`, `WK` and `WV`, and from earlier lessons `matmul`, `transpose`, `softmax_rows`, `hide_future` and `show`.

### Step 1: every word gets three vectors

The words lie in `X` as rows, so a matrix is applied to all of them with `X @ W.T`, as in [the layer you built](#/l/1-neural-networks/matrices~step-4-a-layer-for-four-words-at-once).

<py-cell id="s1-project" title="Step 1 · queries, keys, values" uses="attention">
<script type="text/x-python" data-part="starter">
def project(X, W):
    """Every row of X through the matrix W, which has the shape (out, in)."""
    return matmul(X, ____)

Q, K, V = project(X, WQ), project(X, WK), project(X, WV)
show("queries [a living thing, a description]", Q)
show("keys    [a living thing, a description]", K)
show("values  [a thing, a description]", V)
</script>
<script type="text/x-python" data-part="solution">
def project(X, W):
    """Every row of X through the matrix W, which has the shape (out, in)."""
    return matmul(X, transpose(W))

Q, K, V = project(X, WQ), project(X, WK), project(X, WV)
show("queries [a living thing, a description]", Q)
show("keys    [a living thing, a description]", K)
show("values  [a thing, a description]", V)
</script>
<script type="text/x-python" data-part="check">
_p = project([[1, 0]], [[1, 2], [3, 4]])
assert _p != [[1, 2]], "You used W as it is. With a square matrix nothing complains, but the rows and columns are swapped. Use transpose(W)."
assert _p == [[1, 3]], f"project([[1, 0]], [[1, 2], [3, 4]]) should be [[1, 3]]. You returned {_p}."
assert Q[3] == [1, 0] and K[2] == [3, 0], f"The query of slept should be [1, 0] and the key of cat [3, 0]. Yours: {Q[3]} and {K[2]}."
</script>
<div data-hint>An error about <code>zip()</code> means that the sizes do not fit: X has 3 numbers per row, and W has 2 rows. Which way round must W lie?</div>
<div data-hint><code>transpose(W)</code></div>
</py-cell>

Read the queries. `slept` asks for a living thing, `[1, 0]`. `cat` asks for a description and pushes living things away, `[-1, 2]`. `the` has only zeros, so it asks nothing.

### Step 2: all scores at once

Each query meets each key. Four queries and four keys make 16 dot products, and one matrix product does them all. Row = who asks. Column = who is asked.

<py-cell id="s2-scores" title="Step 2 · the table of scores" uses="attention" needs="s1-project">
<script type="text/x-python" data-part="starter">
def score_table(Q, K):
    """Row t, column j: the query of word t dotted with the key of word j."""
    return ____

show("scores", score_table(Q, K))
</script>
<script type="text/x-python" data-part="solution">
def score_table(Q, K):
    """Row t, column j: the query of word t dotted with the key of word j."""
    return matmul(Q, transpose(K))

show("scores", score_table(Q, K))
</script>
<script type="text/x-python" data-part="check">
_s = score_table([[1, 0], [0, 1]], [[5, 6], [7, 8]])
assert _s != [[5, 6], [7, 8]], "Rows and columns are swapped. The words that ask are the rows, so the queries stand on the left. The keys go on the right, transposed."
assert _s == [[5, 7], [6, 8]], f"score_table([[1, 0], [0, 1]], [[5, 6], [7, 8]]) should be [[5, 7], [6, 8]]. You returned {_s}."
assert score_table(Q, K)[3] == [0, 0, 3, 1], "The row of slept should be [0, 0, 3, 1]."
</script>
<div data-hint><code>matmul(A, B)</code> dots every row of A with every <em>column</em> of B. The keys are rows.</div>
<div data-hint><code>matmul(Q, transpose(K))</code></div>
</py-cell>

There is your row, `0 0 3 1`. And look at `tired`: it gives `cat` a 6. It would love to look there, but the cat comes later.

### Step 3: the frame from the last lesson

Nothing new here. Hide the future, make shares, collect. One difference: we collect the **values**, not the word vectors.

<py-cell id="s3-attend" title="Step 3 · shares, then values" uses="attention" needs="s2-scores">
<script type="text/x-python" data-part="starter">
def attend(Q, K, V):
    """Shares and collected values, one row per word."""
    shares = softmax_rows(____)              # the scores, with the future hidden
    return shares, ____

shares, out = attend(Q, K, V)
show("shares", shares, digits=3)
show("collected [a thing, a description]", out)
</script>
<script type="text/x-python" data-part="solution">
def attend(Q, K, V):
    """Shares and collected values, one row per word."""
    shares = softmax_rows(hide_future(score_table(Q, K)))              # the scores, with the future hidden
    return shares, matmul(shares, V)

shares, out = attend(Q, K, V)
show("shares", shares, digits=3)
show("collected [a thing, a description]", out)
</script>
<script type="text/x-python" data-part="check">
_a, _o = attend(Q, K, V)
assert _a[1][2] < 0.01, f"tired gives cat a share of {_a[1][2]:.2f}, but the cat has not come yet. Hide the future before softmax: hide_future(...)."
assert abs(_a[3][2] - 0.81) < 0.005, f"slept should give cat a share of 0.81. Yours is {_a[3][2]:.2f}. Softmax takes the scores, score_table(Q, K)."
assert len(_o[0]) == 2, "The result has the wrong width. Collect the values: matmul(shares, V)."
assert rounded(_o) != rounded(matmul(_a, K)), "You collected the keys. They only decide the shares. What is handed over is V."
assert rounded(_o) == [[0, 0], [0, 2], [0, 3.92], [3.24, 0.16]], f"Expected [[0, 0], [0, 2], [0, 3.92], [3.24, 0.16]]. Yours: {rounded(_o)}."
</script>
<div data-hint>From the inside out: <code>score_table</code>, then <code>hide_future</code>, then <code>softmax_rows</code>.</div>
<div data-hint><code>matmul(shares, V)</code></div>
</py-cell>

Read the last table.

- **`slept`** collected `[3.24, 0.16]`: "a thing did it". That is 0.81 × 4 from the cat's value `[4, 0]`.
- **`cat`** collected `[0, 3.92]`: "I am described". It gave `tired` 98% of its share.
- **`tired`** could see only `the` and itself. Both score 0, so it splits its share in half.

### Step 4: a new sentence, the same head

Now the test that typed scores would fail. Put everything into one function and give it a sentence with other words and another length.

<py-cell id="s4-head" title="Step 4 · one head, any sentence" uses="attention" needs="s3-attend">
<script type="text/x-python" data-part="starter">
def head(X, WQ, WK, WV):
    """One attention head. X has one row per word, for any number of words."""
    return attend(____)

words2 = ["the", "old", "grey", "bird", "sang"]
X2 = [[0, 0, 0], [0, 0, 2], [0, 0, 1], [1, 1, 0], [0, 1, 0]]

shares2, out2 = head(X2, WQ, WK, WV)
show("shares", shares2, words2, digits=3)
show("collected [a thing, a description]", out2, words2)
</script>
<script type="text/x-python" data-part="solution">
def head(X, WQ, WK, WV):
    """One attention head. X has one row per word, for any number of words."""
    return attend(project(X, WQ), project(X, WK), project(X, WV))

words2 = ["the", "old", "grey", "bird", "sang"]
X2 = [[0, 0, 0], [0, 0, 2], [0, 0, 1], [1, 1, 0], [0, 1, 0]]

shares2, out2 = head(X2, WQ, WK, WV)
show("shares", shares2, words2, digits=3)
show("collected [a thing, a description]", out2, words2)
</script>
<script type="text/x-python" data-part="check">
_a, _o = head(X2, WQ, WK, WV)
assert len(_a) == 5, f"The new sentence has 5 words, and your table has {len(_a)} rows. Use the X that comes in, not the Q, K and V of the old sentence."
assert abs(_a[3][1] - 0.61) < 0.005, f"bird should give old a share of 0.61. Yours is {_a[3][1]:.2f}. The order is queries, keys, values."
assert abs(_o[4][0] - 1.13) < 0.01, f"sang should collect about [1.13, 0.46]. Yours: {rounded([_o[4]])[0]}. The third one is project(X, WV)."
</script>
<div data-hint><code>attend</code> wants three tables. You make each with <code>project</code>.</div>
<div data-hint><code>project(X, WQ), project(X, WK), project(X, WV)</code></div>
</py-cell>

`bird` splits its attention: 0.61 to `old`, 0.22 to `grey`. `sang` finds the bird, with 0.56. No number in the matrices changed. The scores are computed from whatever words are there. That is the whole difference to the last lesson, and it is the reason why this works on sentences nobody has seen.

### The same head in NumPy

<py-cell id="s5-numpy" title="One head in NumPy" uses="attention" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def np_head(x, wq, wk, wv):
    q, k, v = x @ wq.T, x @ wk.T, x @ wv.T                       # (n, 2) each
    scores = q @ k.T                                             # (n, n)
    visible = np.tril(np.ones_like(scores)) == 1                 # the triangle of the last lesson
    powers = np.exp(np.where(visible, scores, -np.inf))
    shares = powers / powers.sum(axis=-1, keepdims=True)         # (n, n), each row adds up to 1
    return shares, shares @ v                                    # (n, 2)

shares, out = np_head(*(np.array(m, dtype=float) for m in (X, WQ, WK, WV)))
print(shares.round(3))
print(out.round(2))
print("same as plain Python:", np.allclose(out, head(X, WQ, WK, WV)[1]))
</script>
</py-cell>

Six lines. Write the shapes beside them, as here, and most mistakes become visible.

## Break it

<break-it id="b1">

**Experiment 1: no matrices.** Three matrices are a lot of numbers to train. Why not use the word's own vector as its query, its key and its value?

<predict-q id="b1-p" kind="choice">

The vector of `cat` is `[2, 1, 0]`. Whom will `cat` look at most?

- `tired`, as before
- <span data-correct>Itself</span>
- All words that it can see, equally

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a word as its own question" uses="attention">
<script type="text/x-python" data-part="starter">
same = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]             # the matrix that changes nothing
show("scores", matmul(X, transpose(X)))
shares, out = head(X, same, same, same)
show("shares", shares, digits=3)
</script>
</py-cell>

<div slot="why">

**Itself, with 0.987.** A vector fits nothing in the sentence as well as its own copy: `[2, 1, 0] · [2, 1, 0]` is 5. `cat` and `tired` have nothing in common, so their score is 0.

Now look at the table of scores. It is symmetric: `slept` gives `cat` a 1, and `cat` gives `slept` a 1. Without the matrices, A cares about B exactly as much as B cares about A. Language is not like that. A verb needs its subject. A noun looks for its adjective.

One shared matrix for queries and keys does not help. Then each word's query *is* its key, so the score of A on B and the score of B on A are the dot product of the same two vectors.

Two different matrices for asking and for being found break the symmetry. That is what they are for: **what you look for is not what you are.**

</div>
</break-it>

<break-it id="b2">

**Experiment 2: two arguments swapped.** Somebody calls `head(X, WK, WQ, WV)`. Both matrices have the shape (2, 3), so nothing complains.

<predict-q id="b2-p" kind="choice">

Now `slept` asks with its old key `[1, 0]`, and the others show their old queries. Whom does it look at most?

- `cat`, since both matrices are still there
- <span data-correct>`tired`</span>
- Itself

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · keys that ask" uses="attention">
<script type="text/x-python" data-part="starter">
right, _ = head(X, WQ, WK, WV)
wrong, out = head(X, WK, WQ, WV)
show("shares, right", right, digits=3)
show("shares, swapped", wrong, digits=3)
print("slept collects", rounded([out[3]])[0])
</script>
</py-cell>

<div slot="why">

**`tired`, with 0.64.** The query of `tired` was `[2, 0]`: it was looking for a living thing. As a key, the same numbers claim "I *am* a living thing". So `slept` believes that `tired` slept, and collects `[0.13, 2.58]`.

The table of scores was flipped along its diagonal: rows became columns. "Who looks at whom" became "who is looked at by whom". The shapes are fine, the rows add up to 1, and the answer is wrong. Compare the scores of one known sentence with a run you trust. A test on shapes cannot find this.

If you train the model *after* the swap, it works: training does not know the names, and it fills whichever matrix you use for asking. It only breaks when you load finished weights in the wrong place.

</div>
</break-it>

## In real models

**The paper.** Your `attend` is formula 1 of *Attention Is All You Need*:

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V$$

`QKᵀ` is Step 2. Softmax and `V` are Step 3. One piece is missing in ours: the division by √dₖ, where dₖ is the number of numbers in a key. In our head it would divide each score by 1.41, and `slept` would give `cat` 0.67 instead of 0.81. Why a large model needs it is [the next lesson](#/l/3-transformer/scaling-and-the-causal-mask), together with the mask.

**The code.** This is the core of a head in Karpathy's *Let's build GPT*, shortened:

```python
self.query = nn.Linear(n_embd, head_size, bias=False)      # and the same for key and value
...
k = self.key(x)      # (B,T,hs)
q = self.query(x)    # (B,T,hs)
wei = q @ k.transpose(-2,-1) * k.shape[-1]**-0.5
...
v = self.value(x)
out = wei @ v
```

`nn.Linear` without a bias is your `project`. The `...` in the middle hides the future and applies softmax.

**The size.** Our head has 3 × 6 = 18 numbers. In nanoGPT with its default settings, a token has 768 numbers, and a head turns them into queries, keys and values of 64 numbers each. That is 3 × 768 × 64 = 147,456 numbers for one head. Each layer has 12 heads, which makes 1,769,472: the size of the matrix `c_attn` that you met in [Matrices](#/l/1-neural-networks/matrices~in-real-models). One matrix, cut into 36 pieces.

Notice what is *not* in this count: the length of the text. A head for 4 words and a head for 100,000 words have the same parameters. Only the table of scores grows.

<figure class="hand-note">
<svg viewBox="0 0 440 206" role="img" aria-label="Crossed out: the model stores which word looks at which. Right: it stores three matrices, and computes the table for every text.">
  <text x="14" y="38" font-size="21">model stores: slept → cat</text>
  <path class="ink no" d="M8 33 L266 25"/>
  <text x="14" y="86" font-size="21">model stores: W_Q, W_K, W_V</text>
  <path class="ink hl" d="M12 95 Q150 102 296 93"/>
  <text x="14" y="128" font-size="18">the table of scores is made fresh for every text</text>
  <text x="14" y="166" font-size="17" class="soft">longer text: bigger table, same matrices</text>
  <text x="14" y="192" font-size="17" class="soft">many heads, many layers: later lessons</text>
</svg>
</figure>

**What to do with this as an engineer**

1. In any attention code, find three things: who makes `q`, who makes `k`, who makes `v`. The rest is the frame.
2. After loading weights into your own code, compare one output with the original program. Shapes prove little.
3. Do not read an attention picture as a reason. It shows shares, not what was handed over. Go deeper has the numbers.

## Go deeper

### Why keys and values are separate

You could use one matrix for both. Then a word could only hand over what it is found by. Look at `slept` in our head. Its key is `[1, 0]`, "I have to do with a living thing", so it can be found. Its value is `[0, 0]`: it hands over nothing.

That leads to a trap. In the row of `slept`, the shares are 0.04, 0.04, 0.81 and 0.11. What arrives is share × value:

| From | share | value | arrives |
|---|---|---|---|
| `the` | 0.04 | `[0, 0]` | `[0, 0]` |
| `tired` | 0.04 | `[0, 4]` | `[0, 0.16]` |
| `cat` | 0.81 | `[4, 0]` | `[3.24, 0]` |
| `slept` | 0.11 | `[0, 0]` | `[0, 0]` |

`slept` gives itself nearly three times the share of `tired`, and gets nothing for it. In a heat map of shares the 0.11 looks more important than the 0.04. In the result it is the other way round. So a picture of attention shows where a head *looked*, and only the values tell what it *took*.

### From a dictionary to an average

One factor in front of the scores turns the same code into three different things. Call it `sharp`.

<py-cell id="d1-lookup" title="Exercise · a dictionary that never misses" uses="attention">
<script type="text/x-python" data-part="starter">
K = [[0, 0], [0, 2], [3, 0], [1, 0]]          # keys and values of our four words
V = [[0, 0], [0, 4], [4, 0], [0, 0]]

def weighted_lookup(query, keys, values, sharp=1):
    """A mix of all values, more of those whose key fits the query."""
    scores = [____ for k in keys]
    return matmul(____, values)[0]            # one row of shares, as a table with one row

for sharp in (0, 1, 10):
    print(f"sharp {sharp:2}:", rounded([weighted_lookup([1, 0], K, V, sharp)])[0])
</script>
<script type="text/x-python" data-part="solution">
K = [[0, 0], [0, 2], [3, 0], [1, 0]]          # keys and values of our four words
V = [[0, 0], [0, 4], [4, 0], [0, 0]]

def weighted_lookup(query, keys, values, sharp=1):
    """A mix of all values, more of those whose key fits the query."""
    scores = [sharp * dot(query, k) for k in keys]
    return matmul([softmax(scores)], values)[0]            # one row of shares, as a table with one row

for sharp in (0, 1, 10):
    print(f"sharp {sharp:2}:", rounded([weighted_lookup([1, 0], K, V, sharp)])[0])
</script>
<script type="text/x-python" data-part="check">
_z = weighted_lookup([1, 0], K, V, 0)
assert _z != [0, 0], "With sharp = 0 all scores are 0 and the result is the plain average of the values, not zero. Put sharp on the scores, before softmax."
assert rounded([_z]) == [[1, 1]], f"With sharp = 0 you should get the average of the values, [1, 1]. Yours: {rounded([_z])[0]}."
assert rounded([weighted_lookup([1, 0], K, V)]) == [[3.24, 0.16]], f"With sharp = 1 this is the row of slept: [3.24, 0.16]. Yours: {rounded([weighted_lookup([1, 0], K, V)])[0]}. Did softmax run on the scores?"
assert rounded([weighted_lookup([1, 0], K, V, 10)]) == [[4, 0]], "With sharp = 10 the cat should win completely: [4, 0]."
</script>
<div data-hint>A score is <code>sharp</code> times the dot product of the query and the key.</div>
<div data-hint><code>[softmax(scores)]</code>, with the outer brackets: a table with one row.</div>
</py-cell>

With 0 it is the plain average of the last lesson. With 10 it is a dictionary: `slept` gets the cat's value and nothing else. With 1 it is in between, and that is where a model can learn. In a hard lookup, a small change of a key changes nothing, until another key suddenly wins. In the soft one, every small change moves the result a little, so training can feel its way.

A model has no `sharp` knob inside the head. It gets the same effect by making the numbers in `W_Q` and `W_K` larger or smaller.

### Where the numbers come from

We chose `W_Q` and `W_K` so that you can follow them. In a model they start random, and training moves them. Here is that, in small.

The task: the last word asks, and it should collect `[4, 0]`, the cat's value, wherever the cat stands. Five short word orders are the training data. We give `W_V` and let the other two learn, 12 numbers. Each step [nudges every number](#/l/1-neural-networks/derivatives-by-nudging) to get its slope, then moves all of them a little downhill.

<py-cell id="d2-learn" title="Exercise · learn to ask" uses="attention">
<script type="text/x-python" data-part="starter">
the, tired, cat, slept = X
TEXTS = [[the, tired, cat, slept], [the, cat, slept], [tired, the, cat, slept], [cat, the, slept], [the, cat, tired, slept]]

def ask(text, wq, wk):
    """The last word asks. Returns its shares and what it collects."""
    q = [dot(row, text[-1]) for row in wq]
    shares = softmax([dot(q, [dot(row, x) for row in wk]) for x in text])
    return shares, matmul([shares], matmul(text, transpose(WV)))[0]

def loss(wq, wk):
    """The average squared distance from [4, 0]."""
    total = 0
    for text in TEXTS:
        thing, description = ask(text, wq, wk)[1]
        total += ____
    return total / len(TEXTS)

def learn(seed, steps=100, rate=0.03, eps=1e-4):
    rng = new_rng(seed)
    wq, wk = random_matrix(2, 3, rng, 0.1), random_matrix(2, 3, rng, 0.1)
    cells = [(row, j) for M in (wq, wk) for row in M for j in range(3)]       # the 12 numbers
    print(f"seed {seed}: loss {loss(wq, wk):.2f}", end="")
    for _ in range(steps):
        base, slopes = loss(wq, wk), []
        for row, j in cells:
            row[j] += eps
            slopes.append((loss(wq, wk) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] ____                                                       # one small step downhill
    print(f" -> {loss(wq, wk):.3f}")
    return wq, wk

X2 = [[0, 0, 0], [0, 0, 2], [0, 0, 1], [1, 1, 0], [0, 1, 0]]                  # the old grey bird sang
for seed in (2, 3):
    wq, wk = learn(seed)
    print("  W_Q", rounded(wq), " W_K", rounded(wk))
    print("  slept looks at:", rounded([ask(TEXTS[0], wq, wk)[0]])[0], " sang looks at:", rounded([ask(X2, wq, wk)[0]])[0])
</script>
<script type="text/x-python" data-part="solution">
the, tired, cat, slept = X
TEXTS = [[the, tired, cat, slept], [the, cat, slept], [tired, the, cat, slept], [cat, the, slept], [the, cat, tired, slept]]

def ask(text, wq, wk):
    """The last word asks. Returns its shares and what it collects."""
    q = [dot(row, text[-1]) for row in wq]
    shares = softmax([dot(q, [dot(row, x) for row in wk]) for x in text])
    return shares, matmul([shares], matmul(text, transpose(WV)))[0]

def loss(wq, wk):
    """The average squared distance from [4, 0]."""
    total = 0
    for text in TEXTS:
        thing, description = ask(text, wq, wk)[1]
        total += (thing - 4) ** 2 + description ** 2
    return total / len(TEXTS)

def learn(seed, steps=100, rate=0.03, eps=1e-4):
    rng = new_rng(seed)
    wq, wk = random_matrix(2, 3, rng, 0.1), random_matrix(2, 3, rng, 0.1)
    cells = [(row, j) for M in (wq, wk) for row in M for j in range(3)]       # the 12 numbers
    print(f"seed {seed}: loss {loss(wq, wk):.2f}", end="")
    for _ in range(steps):
        base, slopes = loss(wq, wk), []
        for row, j in cells:
            row[j] += eps
            slopes.append((loss(wq, wk) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] -= rate * slope                                            # one small step downhill
    print(f" -> {loss(wq, wk):.3f}")
    return wq, wk

X2 = [[0, 0, 0], [0, 0, 2], [0, 0, 1], [1, 1, 0], [0, 1, 0]]                  # the old grey bird sang
for seed in (2, 3):
    wq, wk = learn(seed)
    print("  W_Q", rounded(wq), " W_K", rounded(wk))
    print("  slept looks at:", rounded([ask(TEXTS[0], wq, wk)[0]])[0], " sang looks at:", rounded([ask(X2, wq, wk)[0]])[0])
</script>
<script type="text/x-python" data-part="check">
_l = loss([[0, 0, 0]] * 2, [[0, 0, 0]] * 2)
assert _l > 0.5, "The loss is too small for a head that asks nothing. Square both misses: thing should be 4, description should be 0."
assert abs(_l - 8.84) < 0.01, f"A head that asks nothing should have the loss 8.84. Yours is {_l:.2f}. Add (thing - 4) ** 2 and description ** 2."
assert loss(wq, wk) < 0.1, f"The loss ended at {loss(wq, wk):.2f}. Go against the slope: row[j] -= rate * slope."
</script>
<div data-hint>Two misses, each squared: <code>thing - 4</code> and <code>description</code>.</div>
<div data-hint><code>-= rate * slope</code></div>
</py-cell>

The loss falls from about 9 to under 0.01. Nobody told the head "look at the cat". It was only told what should arrive, and looking at the cat was the way to get it.

It also works on a sentence that it never saw: `sang` gives `bird` 0.82. This is a toy with five training texts and vectors that make the task easy, so do not take more from it than that.

Compare the two runs. With seed 2 the large numbers are −1.54 in `W_Q` and −1.45 in `W_K`. With seed 3 they are 1.50 and 1.43. Opposite signs, and the same shares to two decimals, because minus times minus is plus. **A single number of a query means nothing. Only query and key together do.** The labels "a living thing" and "a description" were our gift to you. A trained head has none.

### When the questions come from another text

Our `project` reads queries, keys and values from the same `X`. Nothing forces that. In translation, the words being written ask, and the words of the original answer: queries from one text, keys and values from the other. Karpathy's notes say: "'self-attention' just means that the keys and values are produced from the same source as queries." With another source it is called [[cross-attention]].

The table of scores is then no longer square. Three asking words and five answering words make a 3 × 5 table. You need no mask, since the other text is complete. You build it in [Encoder-decoder](#/l/3-transformer/encoder-decoder-and-beam-search).

### What it costs

For n words with d numbers in each query, the scores take n × n × d multiplications. The paper's table lists self-attention as O(n² · d) per layer. Double the text, and this part of the work is four times as large. In return, any word reaches any earlier word in one step, however far away it is.

The three projections grow only with n. So for short texts they dominate, and for long texts the table does. [Why full attention is expensive](#/l/4-architectures/why-attention-is-expensive) counts it properly.

### What one head cannot do

- **One mix per word.** `slept` got one row of shares. If it wants both *who* slept and *how*, it must blend them. So models run [several heads](#/l/3-transformer/multi-head-attention) side by side.
- **No order.** Swap `the` and `tired`, and `slept` collects the same. [Positions](#/l/3-transformer/positional-encoding) are added separately.
- **Only mixing.** A head adds up values. Working on what arrived is the job of [the feed-forward block](#/l/3-transformer/the-mlp-block) after it.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Loaded weights, shapes fine, output is nonsense | Q and K swapped, or a square matrix without its transpose | Compare the scores of one known sentence |
| Every word looks at itself | Q and K come from the same matrix | Is the table of scores symmetric? |
| All shares of a row are equal | The query is all zeros | Print the query. A zero vector asks nothing |
| One share is 1.000, always | Scores are far too large | Print the scores. The next lesson divides them |
| Result has the width of X | You collected X or forgot `W_V` | Look at the last shape: (n, value size) |
| Works for 4 words, fails for 5 | A size of the text is fixed somewhere | Only the matrices may have fixed sizes |

### Harder exercises

1. Flip the sign of all numbers in `WQ` and in `WK`. Predict the shares, then check. What if you flip only one of them?
2. Change `WQ` so that `slept` looks at `tired`. One number is enough. (The middle number of the second row: make it 3. The score is then 6 against 3.)
3. Give `head` a parameter `source`, so that keys and values come from another table. Let `X2` ask and `X` answer, without a mask. Which shape does the table of shares have? (5 × 4.)
4. Values may have another width than keys. Make `WV` a 5 × 3 matrix. Which shapes change, and which stay?

### Interview questions

**Explain query, key and value.** Each token makes three vectors from its own. The query says what it looks for, the key what it can be found by, the value what it hands over. Scores are query · key, softmax makes shares, and the output is the shares times the values.

**Why not use the token's vector for all three?** Then scores are symmetric, and a token tends to fit itself best. Asking and being found need different matrices. And a separate value lets a token hand over something else than what it is found by.

**What does the model store, and what is computed for each text?** It stores the three matrices, whose sizes do not depend on the length of the text. Queries, keys, values and the table of scores are computed for each text.

**What makes it self-attention?** Queries, keys and values come from the same sequence. In cross-attention the keys and values come from another one.

**A heat map shows that a word gets 30% of the attention. Did it matter for the answer?** The map alone cannot say. The value may be close to zero, and other heads and layers also add to the result. I would change or remove that word's contribution and see whether the output moves.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A query, a key, a value: what does each one say, and where do they come from?

<div slot="answer">

What I look for, what I can be found by, what I hand over. Each is a learned matrix times the word's own vector.

</div>
</recall-q>
<recall-q id="r2">

From Q, K and V to the output: name the steps in order.

<div slot="answer">

Q @ K transposed gives the scores. Hide the future with −∞. Softmax makes each row into shares. Shares @ V is the output.

</div>
</recall-q>
<recall-q id="r3">

Why does a head need two different matrices for queries and keys?

<div slot="answer">

With one matrix the scores are symmetric: A cares about B as much as B about A, and mostly each word fits itself. What a word looks for is not what it is.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vaswani-attention-2017,karpathy-lets-build-gpt,karpathy-gpt-dev-notebook"></res-list>
