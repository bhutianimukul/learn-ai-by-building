---
id: 1-neural-networks/matrices
title: Matrices
build: A matrix as a function that moves vectors. You apply one by hand, recover one from a function you cannot see into, multiply two, and run a small layer over four words at once.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "vectors", "numpy-shapes"]
widget: matrices
sources:
  - 3Blue1Brown, Linear transformations and matrices | https://www.3blue1brown.com/lessons/linear-transformations | 2016-08-07
  - 3Blue1Brown, Matrix multiplication as composition | https://www.3blue1brown.com/lessons/matrix-multiplication | 2016-08-08
  - PyTorch 2.16 documentation, torch.nn.Linear | https://docs.pytorch.org/docs/2.16/generated/torch.nn.Linear.html | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Hu et al., LoRA | https://arxiv.org/abs/2106.09685 | 2021
---

Most of the numbers in a language model sit in matrices. A [[matrix]] is a grid of numbers. That tells you how it is stored, not what it does.

What it does: a matrix is a **function**. A vector goes in, a vector comes out. The grid is the function's source code, and you will learn to read it. Then "multiply two matrices" stops being a strange rule. It means "call one function on the result of the other".

You need [the dot product](#/l/1-neural-networks/vectors-and-dot-products): multiply matching positions, then add.

### What runs on this page

- **All numbers are invented by hand**, small enough to check on paper. No model made them, and no model runs.
- **The code is plain Python, and every result in the text was printed by it.** The exception is the NumPy in Step 4. The author's machine has no NumPy, so that cell was tried with a small imitation of the calls it makes, not with the real library.

## Predict

Two functions move a point on paper.

```python
def stretch(p):  return [2 * p[0], p[1]]      # twice as far to the right
def turn(p):     return [-p[1], p[0]]         # a quarter turn to the left
```

`turn(stretch([3, 1]))` is `[-1, 6]`.

<predict-q id="p-order" kind="number" answer="-2">

What is the *first* number of `stretch(turn([3, 1]))`?

<div slot="reveal">

**−2.** The turn gives `[-1, 3]`, and the stretch makes it `[-2, 3]`. Not the same point as `[-1, 6]`.

The order of two functions matters, which surprises no programmer. Both of these functions are matrices, so the order of a matrix product matters too. School teaches that as a rule to remember. Here it is only `f(g(x))` against `g(f(x))`.

</div>
</predict-q>

## Play

The four numbers are one matrix. The faint grid shows where it moves the whole sheet of paper. The arrows show where `[1, 0]`, `[0, 1]` and your own vector land.

1. Press **Stretch**, then **Turn**. Compare the two columns of the matrix with the landing points of `[1, 0]` and `[0, 1]`. What do you notice?
2. Press **Flatten**. What happened to the sheet? Could you undo it?
3. Press **Stretch**, choose **Turn** as the second matrix, and change the order.

<matrix-board id="mboard"></matrix-board>

The player takes your first matrix and your vector, and computes the result in two ways.

<flow-player flow="matrix-two-readings" input-from="#mboard" title="The same matrix, read by rows and by columns"></flow-player>

## The idea

### A grid you can call

Here is the whole operation. One dot product per row.

```python
def apply(M, v):
    return [dot(row, v) for row in M]
```

Take the stretch from above. As a grid it is `[[2, 0], [0, 1]]`:

```
[2, 0] · [3, 1]  =  6
[0, 1] · [3, 1]  =  1        →  [6, 1]
```

<catch-up id="dot-product">

In this lesson: each row of the matrix is dotted with the vector. A matrix with 2 rows makes 2 numbers.

</catch-up>

### Two ways to read the grid

**By rows: each row is a question to the input.** The row `[2, 0]` asks "twice your first number, please". A matrix with 1,000 rows asks 1,000 questions at once. This reading explains what a layer computes.

**By columns: each column is a landing place.** The vector `[1, 0]` picks out the first column. `[0, 1]` picks out the second. And every other vector is a mix of those two: `[3, 1]` is 3 times `[1, 0]` plus 1 times `[0, 1]`. So its landing place is 3 times the first column plus 1 times the second.

<figure class="hand-note">
<svg viewBox="0 0 440 226" role="img" aria-label="The matrix 2 0, 0 1 read in two ways. A row is a question to the input. A column is where one unit arrow lands.">
  <text x="30" y="56" font-size="28">[ 2   0 ]</text>
  <text x="30" y="98" font-size="28">[ 0   1 ]</text>
  <path class="ink hl" d="M22 66 Q80 72 138 65"/>
  <path class="ink" d="M150 48 L196 48 M186 41 L198 48 L186 55"/>
  <text x="208" y="46" font-size="19">a row: one question,</text>
  <text x="208" y="68" font-size="19">one number out</text>
  <path class="ink" d="M54 110 L54 140 M47 131 L54 142 L61 131"/>
  <text x="30" y="166" font-size="19">a column: where [1, 0] lands</text>
  <text x="30" y="204" font-size="18" class="soft">rows tell you what it computes. columns tell you what it does.</text>
</svg>
</figure>

3Blue1Brown puts the second reading like this: you can "interpret the columns as the two special vectors where" `[1, 0]` and `[0, 1]` land, and "everything else will follow".

<predict-q id="i-col" kind="number" answer="7">

The matrix is `[[1, 2], [3, 4]]`. What is the second number of the result for the vector `[1, 1]`?

<div slot="reveal">

**7.** By rows: `[3, 4] · [1, 1] = 7`. By columns: `[1, 3] + [2, 4] = [3, 7]`. Same result, two readings.

</div>
</predict-q>

### The shape is a type

A matrix with 2 rows and 3 columns has the shape `(2, 3)`. Read it as a signature:

```python
def layer(v: three_numbers) -> two_numbers      # shape (2, 3): out first, then in
```

The number of columns must equal the size of the input. The number of rows is the size of the output. And two functions can be chained when the output of the first fits the input of the second:

```
(2, 3)  after  (3, 5)   →   (2, 5)       5 numbers in, 3 in the middle, 2 out
```

The two inner sizes must match, and they disappear. You have seen [this rule in NumPy](#/l/0-start/just-enough-numpy~multiply-and-add-with). It is a type check.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="A times B times v is a call A of B of v. It is read from right to left.">
  <text x="20" y="44" font-size="30">A B v</text>
  <text x="124" y="42" font-size="20">=  A( B( v ) )</text>
  <path class="ink hl" d="M112 62 Q66 84 26 62 M36 60 L24 60 L30 72"/>
  <text x="20" y="112" font-size="19">B runs first.</text>
  <text x="20" y="138" font-size="19">read from right to left,</text>
  <text x="20" y="164" font-size="19">like any nested call</text>
</svg>
</figure>

### How it looks in a paper

A matrix is written with a capital letter. **Mv** means `apply(M, v)`. **AB** means "the one matrix that does B, then A". **M**ᵀ, said "M transpose", is the grid with rows and columns swapped: [[transpose]].

## Code along

Four steps. Already loaded: `dot`, `transpose`, `shape`, and the matrices `STRETCH` and `TURN`.

`W` is a small [[layer]], with three numbers in and two out. Its first row is the query of the last lesson: "names a thing, is alive, is not a description".

### Step 1: call a matrix

<py-cell id="s1-apply" title="Step 1 · apply" uses="mat_ops">
<script type="text/x-python" data-part="starter">
def apply(M, v):
    return [____ for row in M]          # one number for each row

print(apply(STRETCH, [3, 1]))
print(apply(TURN, [3, 1]))
print("shape of W:", shape(W), " cat ->", apply(W, [2, 1, 0]))
</script>
<script type="text/x-python" data-part="solution">
def apply(M, v):
    return [dot(row, v) for row in M]   # one number for each row

print(apply(STRETCH, [3, 1]))
print(apply(TURN, [3, 1]))
print("shape of W:", shape(W), " cat ->", apply(W, [2, 1, 0]))
</script>
<script type="text/x-python" data-part="check">
_a = apply([[1, 2], [3, 4]], [1, 1])
assert _a != [4, 6], "You used the columns. For now take the rows: each result is one row dotted with v."
assert isinstance(_a, list) and all(isinstance(x, (int, float)) for x in _a), f"Each row must give ONE number, and yours gave {_a}. Multiply matching positions and add them: dot(row, v)."
assert _a == [3, 7], f"apply([[1, 2], [3, 4]], [1, 1]) should be [3, 7]. You returned {_a}."
assert apply(W, [2, 1, 0]) == [5, 1], "Three numbers in and two out: apply(W, [2, 1, 0]) should be [5, 1]."
</script>
<div data-hint>What turns a row and a vector into one number? You built it in the last lesson.</div>
<div data-hint><code>dot(row, v)</code></div>
</py-cell>

The 5 is the score that `cat` got from the query in the last lesson. The second row asks something else, and gets a 1. So a layer is a list of questions, asked at the same time.

### Step 2: recover the matrix from the function

Somebody gives you a function and no source code. You are told only that it is a matrix. How many calls do you need to know it completely?

One for each input position. Send `[1, 0]`, then `[0, 1]`. The answers are the columns.

<py-cell id="s2-probe" title="Step 2 · two calls tell you everything" uses="mat_ops">
<script type="text/x-python" data-part="starter">
def matrix_of(f, n):
    """The matrix behind f, which takes n numbers."""
    columns = []
    for j in range(n):
        unit = [1 if i == j else 0 for i in range(n)]      # all zeros, and a 1 in position j
        columns.append(____)
    return ____                                            # we store rows, not columns

def stretch(p): return [2 * p[0], p[1]]
def turn(p):    return [-p[1], p[0]]
def both(p):    return turn(stretch(p))

print("stretch:", matrix_of(stretch, 2))
print("turn:   ", matrix_of(turn, 2))
print("both:   ", matrix_of(both, 2))
</script>
<script type="text/x-python" data-part="solution">
def matrix_of(f, n):
    """The matrix behind f, which takes n numbers."""
    columns = []
    for j in range(n):
        unit = [1 if i == j else 0 for i in range(n)]      # all zeros, and a 1 in position j
        columns.append(f(unit))
    return transpose(columns)                              # we store rows, not columns

def stretch(p): return [2 * p[0], p[1]]
def turn(p):    return [-p[1], p[0]]
def both(p):    return turn(stretch(p))

print("stretch:", matrix_of(stretch, 2))
print("turn:   ", matrix_of(turn, 2))
print("both:   ", matrix_of(both, 2))
</script>
<script type="text/x-python" data-part="check">
_m = matrix_of(turn, 2)
assert _m != [[0, 1], [-1, 0]], "Your answers are lying down as rows. Each answer is a COLUMN of the matrix: transpose(columns)."
assert _m == [[0, -1], [1, 0]], f"The quarter turn should be [[0, -1], [1, 0]]. You returned {_m}. Send the unit vector through f: f(unit)."
_g = matrix_of(lambda v: [v[0] + v[1] + v[2], 5 * v[2]], 3)
assert _g == [[1, 1, 1], [0, 0, 5]], f"A function with 3 numbers in and 2 out has a matrix of 2 rows and 3 columns: [[1, 1, 1], [0, 0, 5]]. You returned {_g}."
</script>
<div data-hint>Call the function on the unit vector: <code>f(unit)</code>.</div>
<div data-hint><code>transpose(columns)</code> turns the list of columns into a list of rows.</div>
</py-cell>

Look at the third line. Stretching and then turning is *one* matrix, `[[0, -1], [2, 0]]`. Two functions became one.

### Step 3: multiply two matrices

`matmul(A, B)` is that one matrix: B first, then A. Its columns are where the unit vectors land. B sends the first unit vector to B's first column. Then A moves that column.

So: **push each column of B through A.**

<py-cell id="s3-matmul" title="Step 3 · multiply = run one after the other" uses="mat_ops" needs="s1-apply">
<script type="text/x-python" data-part="starter">
def matmul(A, B):
    """The one matrix that does B first and then A."""
    new_columns = [____ for column in transpose(B)]
    return transpose(new_columns)

v = [3, 1]
print("one matrix: ", matmul(TURN, STRETCH))
print("its result: ", apply(matmul(TURN, STRETCH), v))
print("two calls:  ", ____)                    # stretch v, then turn it
print("other order:", apply(matmul(STRETCH, TURN), v))
</script>
<script type="text/x-python" data-part="solution">
def matmul(A, B):
    """The one matrix that does B first and then A."""
    new_columns = [apply(A, column) for column in transpose(B)]
    return transpose(new_columns)

v = [3, 1]
print("one matrix: ", matmul(TURN, STRETCH))
print("its result: ", apply(matmul(TURN, STRETCH), v))
print("two calls:  ", apply(TURN, apply(STRETCH, v)))      # stretch v, then turn it
print("other order:", apply(matmul(STRETCH, TURN), v))
</script>
<script type="text/x-python" data-part="check">
_p = matmul(TURN, STRETCH)
assert _p != [[0, -2], [1, 0]], "That is the other order: turn first, then stretch. In matmul(A, B) the columns of B go through A."
assert _p == [[0, -1], [2, 0]], f"matmul(TURN, STRETCH) should be [[0, -1], [2, 0]]. You returned {_p}. Each new column is apply(A, column)."
_q = matmul([[1, 0, 2], [0, 1, 1]], [[1, 2], [3, 4], [5, 6]])
assert _q == [[11, 14], [8, 10]], f"Shapes (2, 3) and (3, 2) give (2, 2): [[11, 14], [8, 10]]. You returned {_q}."
</script>
<div data-hint>One column of B is a vector. Move it with A: <code>apply(A, column)</code>.</div>
<div data-hint>Two calls, the inner one first: <code>apply(TURN, apply(STRETCH, v))</code>.</div>
</py-cell>

The second and third lines agree, `[-1, 6]`. The last one is the other order, `[-2, 3]`, from Predict.

Look inside `matmul`. Every number in the result is one row of A dotted with one column of B. That is the school rule, and now you know where it comes from.

### Step 4: a layer, for four words at once

A model never sends one vector through a layer. It sends all the words together, as a matrix `X` with **one row per word**. Now the vectors lie down as rows, and the layer expects them as columns. The usual answer is to swap `W` instead: `X @ W.T`.

Then a [[bias]] is added: one extra number per output, the same for every word.

<catch-up id="numpy-shapes">

In this lesson: `X` has the shape (4, 3), four words with three numbers each. `W.T` has the shape (3, 2).

</catch-up>

<py-cell id="s4-layer" title="Step 4 · the layer in NumPy" uses="mat_ops" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def layer(X, W, b):
    """One row per word in, one row per word out."""
    return ____

out = layer(np.array(X), np.array(W), np.array(B))
print("shapes:", np.array(X).shape, "->", out.shape)
for word, row in zip(WORDS, out.tolist()):
    print(f"{word:6}", row)
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

def layer(X, W, b):
    """One row per word in, one row per word out."""
    return X @ W.T + b

out = layer(np.array(X), np.array(W), np.array(B))
print("shapes:", np.array(X).shape, "->", out.shape)
for word, row in zip(WORDS, out.tolist()):
    print(f"{word:6}", row)
</script>
<script type="text/x-python" data-part="check">
_o = layer(np.array(X), np.array(W), np.array([0, 10]))
assert _o.shape == (4, 2), f"Four words with two numbers each: the shape should be (4, 2). Yours is {_o.shape}. Keep one row per word: X @ W.T."
assert _o.tolist() != [[0, 0], [-2, 2], [5, 1], [1, 1]], "The bias is missing. Add b at the end."
assert _o.tolist() == [[0, 10], [-2, 12], [5, 11], [1, 11]], f"Expected [[0, 10], [-2, 12], [5, 11], [1, 11]]. Yours: {_o.tolist()}."
_one = [[dot(row, x) for row in W] for x in X]
assert layer(np.array(X), np.array(W), np.array([0, 0])).tolist() == _one, "Without a bias, each row must equal apply(W, x) for that word."
</script>
<div data-hint>A message about a mismatch in the core dimension means that the inner sizes differ. (4, 3) @ (2, 3) does not fit. (4, 3) @ (3, 2) does.</div>
<div data-hint><code>X @ W.T + b</code></div>
</py-cell>

This is a complete [[linear layer|linear-layer]]. The four words did not see each other: each row went through the same function. That is why it can all run at the same time.

## Break it

<break-it id="b1">

**Experiment 1: forget the `.T`.** Our `W` had the shape (2, 3), so a missing `.T` raises an error. Many matrices in a model are square. Here a layer turns every word to the left with `TURN`, and somebody writes `X @ W`.

<predict-q id="b1-p" kind="choice">

What happens to the word `[3, 1]`? The right answer is `[-1, 3]`.

- An error, because the shapes do not fit
- The same result, since `TURN` is square
- <span data-correct>A wrong result, without an error</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · square, so nobody complains" uses="mat_ops">
<script type="text/x-python" data-part="starter">
words = [[3, 1]]                                            # one word, as a row

print("right, X @ W.T:", matmul(words, transpose(TURN)))
print("wrong, X @ W:  ", matmul(words, TURN))
print("called directly:", apply(TURN, [3, 1]))

symmetric = [[2, 1], [1, 3]]                                # the same grid when you swap rows and columns
print("a test that cannot see it:", matmul(words, symmetric) == matmul(words, transpose(symmetric)))
</script>
</py-cell>

<div slot="why">

**`[1, -3]`, and no error.** The sheet was turned to the right instead of to the left. The type check compares sizes, and the sizes are fine.

The last line shows how the bug survives a test: a symmetric matrix gives the same result both ways, and so does the matrix that changes nothing. Test with a matrix that is not square. If you must use a square one, choose one that is not symmetric.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a deep network with nothing in between.** You stack four layers, each a 3 × 3 matrix, and hope that depth makes the model smarter.

<predict-q id="b2-p" kind="number" answer="1">

How many matrices do you need to get exactly the same results as the four?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · four layers, one layer" uses="mat_ops">
<script type="text/x-python" data-part="starter">
rng = new_rng()
layers = [random_matrix(3, 3, rng) for _ in range(4)]

v, one = [1, 2, -1], layers[0]
result = apply(layers[0], v)
for L in layers[1:]:
    result = apply(L, result)            # go through every layer
    one = matmul(L, one)                 # or melt the layers into one matrix
print("four layers:", result)
print("one matrix: ", apply(one, v))

up, down = [[1], [-1]], [[1, 1]]         # two layers: 1 number -> 2 numbers -> 1 number
for x in (3, -3):
    plain = apply(down, apply(up, [x]))
    bent = apply(down, relu(apply(up, [x])))         # relu: negative numbers become 0
    print(f"x = {x:2}  plain: {plain}  with relu: {bent}")
</script>
</py-cell>

<div slot="why">

**One.** Both lines print `[-228, 285, -59]`. A function made of matrices is a matrix, however many you stack. You pay for four layers and get one.

The last two lines show the repair. Between the layers, put a function that is *not* a matrix. [[ReLU|relu]] is the simplest: negative numbers become 0. With it, two tiny layers compute 3 for both 3 and −3: the absolute value. No matrix can do that, since a matrix that sends 3 to 3 must send −3 to −3. A function between the layers that bends is called an [[activation function|activation-function]]. It is the reason that depth is worth anything, and [a multi-layer perceptron](#/l/1-neural-networks/an-mlp) uses it to learn what one layer cannot.

</div>
</break-it>

## In real models

**A layer.** PyTorch is the library most models are written in. Its `nn.Linear` "applies an affine linear transformation to the incoming data: y = xAᵀ + b". That is your Step 4. *Affine* means "a matrix, plus a bias". The weight is stored with the shape `(out_features, in_features)`: out first, as in our `W`.

**The sizes.** By default nanoGPT, a small public version of GPT-2, uses 768 numbers for each token. Three of its matrices, counted without the bias:

| Matrix | In → out | Numbers |
|---|---|---|
| `c_attn`: makes query, key and value | 768 → 2,304 | 1,769,472 |
| `c_fc`: the wide step of the feed-forward part | 768 → 3,072 | 2,359,296 |
| `lm_head`: one score for each token | 768 → 50,304 | 38,633,472 |

The first one answers a question from the last lesson: where do queries, keys and values come from? From one matrix. Its output of 2,304 numbers is cut into three pieces of 768. These are the numbers that training sets, and "a model has so many parameters" mostly counts them.

**Attention.** With all queries as rows of `Q` and all keys as rows of `K`, every score comes from one product: `Q @ K.T`. Row 3, column 5 is how much word 3 looks at word 5. The shape is (words, words), which is why long texts are expensive.

**Embedding lookup.** The first step of a model fetches row 217 for token 217. That is a matrix product as well, with a vector that is 0 everywhere and 1 at position 217. No program multiplies there. It reads the row. Go deeper checks that.

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="Crossed out: more layers means a smarter model. The right version: matrix, bend, matrix, bend. Without the bend, all layers are one.">
  <text x="12" y="34" font-size="22">matrix, matrix, matrix = deep</text>
  <path class="ink no" d="M6 29 L322 22"/>
  <text x="336" y="34" font-size="17" class="soft">= one matrix</text>
  <path class="ink" d="M40 48 L40 74 M33 66 L40 76 L47 66"/>
  <text x="12" y="106" font-size="22">matrix, bend, matrix, bend</text>
  <path class="ink hl" d="M10 116 Q150 124 292 114"/>
  <text x="12" y="150" font-size="18" class="soft">the matrices hold the knowledge.</text>
  <text x="12" y="174" font-size="18" class="soft">the bends keep them apart.</text>
</svg>
</figure>

**What to do with this as an engineer**

1. Write the shape as a comment on every line that has an `@`. Most bugs are visible there.
2. Read a product from right to left, like nested calls.
3. When you see a weight shape, ask which number is "in" and which is "out". PyTorch and Step 4 say out first.

## Go deeper

### What a matrix cannot do

A function is [[linear]] when it respects both operations of the last lesson:

```
f(a + b)  =  f(a) + f(b)          add before or after, same result
f(k × a)  =  k × f(a)             scale before or after, same result
```

A matrix keeps both promises. The reverse is also true, and Step 2 is the proof. If `f` keeps them, then the answers for the unit vectors fix every other answer, because every vector is a scaled sum of unit vectors. So "linear function" and "matrix" are the same thing.

From the second line with k = 0 follows `f(0) = 0`. A matrix cannot move the zero vector. It cannot bend a line either. 3Blue1Brown states the two conditions as pictures: "all lines must remain lines, without getting curved, and the origin must remain fixed in place."

A layer needs to do both. The bias moves zero. The activation function bends. This is why a layer is always `matrix, bias, bend`, and why Step 2 gives nonsense for a function with a bias: the bias is in every answer, so it ends up in every column. To recover such a layer, call `f` on all zeros first. The answer is the bias. Subtract it from the others.

### The school rule, derived

Take `A = [[a, b], [c, d]]` and `B = [[e, f], [g, h]]`. The first column of B is `[e, g]`. Push it through A, by columns:

```
e × [a, c]  +  g × [b, d]   =   [a e + b g,  c e + d g]
```

That is the first column of AB. Its top number is the first *row* of A, `[a, b]`, dotted with the first *column* of B, `[e, g]`. The same holds for the second column. So "row times column" is no definition that somebody chose. It is what you get when you run one function after the other.

It follows at once that `(A B) C = A (B C)`. Both mean "C, then B, then A". You may move the brackets. You may not change the order.

### The brackets decide the price

Results are equal wherever you put the brackets. The work is not. A product of the shapes `(n, k)` and `(k, m)` has n × m results, and each is a dot product of k numbers. So it takes n × k × m multiplications.

<py-cell id="d1-cost" title="Exercise · which brackets?" uses="mat_ops">
<script type="text/x-python" data-part="starter">
def cost(left, right):
    """Multiplications for a product of these two shapes, and the shape of the result."""
    (n, k), (k2, m) = left, right
    assert k == k2, f"{left} @ {right}: the inner sizes differ"
    return ____, (n, m)

def left_first(a, b, c):                 # (A B) C
    first, ab = cost(a, b)
    second, _ = cost(ab, c)
    return first + second

def right_first(a, b, c):                # A (B C)
    first, bc = cost(b, c)
    second, _ = ____
    return first + second

A = B2 = (1000, 1000)
v = (1000, 1)                            # one vector, as a column
print("(A B) v:", f"{left_first(A, B2, v):,}")
print("A (B v):", f"{right_first(A, B2, v):,}")
</script>
<script type="text/x-python" data-part="solution">
def cost(left, right):
    """Multiplications for a product of these two shapes, and the shape of the result."""
    (n, k), (k2, m) = left, right
    assert k == k2, f"{left} @ {right}: the inner sizes differ"
    return n * k * m, (n, m)

def left_first(a, b, c):                 # (A B) C
    first, ab = cost(a, b)
    second, _ = cost(ab, c)
    return first + second

def right_first(a, b, c):                # A (B C)
    first, bc = cost(b, c)
    second, _ = cost(a, bc)
    return first + second

A = B2 = (1000, 1000)
v = (1000, 1)                            # one vector, as a column
print("(A B) v:", f"{left_first(A, B2, v):,}")
print("A (B v):", f"{right_first(A, B2, v):,}")
</script>
<script type="text/x-python" data-part="check">
_c = cost((2, 3), (3, 5))[0]
assert _c != 10, "10 is the number of results, n × m. Each result needs k multiplications too."
assert _c == 30, f"(2, 3) @ (3, 5) makes 10 numbers with 3 multiplications each: 30. You returned {_c}."
_r = right_first((2, 3), (3, 4), (4, 5))
assert _r == 90, f"B C costs 3×4×5 = 60 and gives (3, 5). Then A with that costs 2×3×5 = 30. Together 90, and yours is {_r}. The second product is A with the RESULT of B C: cost(a, bc)."
</script>
<div data-hint>There are n × m results, and each one is a dot product of k numbers.</div>
<div data-hint>The second product is A with the result of the first: <code>cost(a, bc)</code>.</div>
</py-cell>

1,001,000,000 against 2,000,000: about 500 times less, for the same answer. The count ignores memory and hardware, so do not read it as time. Its lesson is about order: when there is one vector at the end of a chain, start there.

### Thin matrices, and why LoRA works on so few numbers

Run it backwards. A 768 × 768 matrix has 589,824 numbers. Take instead a `(768, 8)` matrix times an `(8, 768)` matrix. The product also has the shape (768, 768). But it was made from 2 × 768 × 8 = 12,288 numbers, 2.1% of them.

The price is freedom. Everything passes through a middle with only 8 numbers, so the output can move in only 8 independent directions. The number of independent directions that a matrix can reach is its [[rank]]. **Flatten** in Play has rank 1: the whole sheet lands on one line, and no function can undo that, because different points landed on the same place.

LoRA is a way to adapt a large model with little training. It "freezes the pre-trained model weights and injects trainable rank decomposition matrices": thin pairs like these, whose product is added to the frozen matrix. You build it in [LoRA](#/l/5-training/lora).

### A lookup is a product

<py-cell id="d2-lookup" title="Exercise · reading a row by multiplying" uses="mat_ops">
<script type="text/x-python" data-part="starter">
def one_hot(i, n):
    """n numbers: 1 at position i, 0 everywhere else."""
    return ____

def lookup(E, i):
    """Row i of the table E, by a matrix product and without E[i]."""
    row = [one_hot(i, len(E))]            # a matrix with one row
    return ____

for i, word in enumerate(WORDS):
    print(word, lookup(X, i), X[i])
</script>
<script type="text/x-python" data-part="solution">
def one_hot(i, n):
    """n numbers: 1 at position i, 0 everywhere else."""
    return [1 if j == i else 0 for j in range(n)]

def lookup(E, i):
    """Row i of the table E, by a matrix product and without E[i]."""
    row = [one_hot(i, len(E))]            # a matrix with one row
    return matmul(row, E)[0]

for i, word in enumerate(WORDS):
    print(word, lookup(X, i), X[i])
</script>
<script type="text/x-python" data-part="check">
_h = one_hot(2, 4)
assert _h != [0, 1, 0, 0], "Positions count from 0, so i = 2 is the third one."
assert _h == [0, 0, 1, 0], f"one_hot(2, 4) should be [0, 0, 1, 0]. You returned {_h}."
_r = lookup([[1, 2], [3, 4], [5, 6]], 1)
assert _r != [[3, 4]], "matmul returns a matrix with one row. Take that row: [0]."
assert _r == [3, 4], f"lookup should return row 1, [3, 4]. You returned {_r}."
</script>
<div data-hint>A comprehension with a condition: <code>1 if j == i else 0</code>.</div>
<div data-hint><code>matmul(row, E)</code> has the shape (1, columns). Its first row is the answer.</div>
</py-cell>

A vector with a single 1 is called [[one-hot]]. For 50,304 tokens the product would do 38,633,472 multiplications to copy 768 numbers, so programs read the row. The view as a product still matters. It says that the embedding table is a layer like any other, and training can change it like any other. In nanoGPT the table and `lm_head` are even the same matrix. The transformer paper did that too: "we share the same weight matrix". The way in reads a row. The way out dots the final vector with every row.

### Rows or columns: two conventions

Maths books stand a vector up as a column and write **Wx**. Code lays vectors down as rows and writes `X @ W.T`. The two are the same statement, swapped:

```
(W @ x).T  =  x.T @ W.T          swapping a product also swaps the order
```

Why does the order swap? Put on socks, then shoes. To describe it from the other side, you start with the shoes. In shapes: `(2, 3) @ (3, 1)` becomes `(1, 3) @ (3, 2)`, and only this order fits.

The transformer paper writes its feed-forward part as `xW₁ + b₁`, with rows and without a transpose. Its W₁ is then stored "in first", the other way round from PyTorch. So a shape in a paper and the shape in a weights file can be swapped, and both are right.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| "mismatch in its core dimension" | The inner sizes differ | Print both shapes. Often a `.T` is missing |
| The model runs and learns badly | A square matrix used the wrong way round | Test with a shape that is not square |
| Loaded weights fit, and outputs are nonsense | The file stores "in first", the code expects "out first" | Compare one layer's output for one known input |
| Every word gets the same change | You added a bias where you wanted a layer | Look at the shape: `(out,)` against `(out, in)` |
| More layers, no better result | No activation function between them | Experiment 2: melt the layers into one and compare |
| `A * B` gives numbers, and they are wrong | `*` multiplies cell by cell | Use `@` |

### Harder exercises

1. Which matrix undoes `TURN`? Which one undoes `STRETCH`? Check with `matmul` that you get `[[1, 0], [0, 1]]`, the [[identity matrix|identity-matrix]] that changes nothing.
2. Apply `TURN` four times by multiplying it with itself. What must come out, before you compute it?
3. Write `layer_of(f, n)`: it returns the matrix *and* the bias of an unknown layer. How many calls does it need for 768 inputs? (769.)
4. Compute the table of all scores, `matmul(X, transpose(X))`, for the four words. Which shape does it have, and why is it the same on both sides of the diagonal?

### Interview questions

**What is a matrix, in one sentence?** A function from vectors to vectors that respects adding and scaling. Its columns are where the unit vectors land.

**Why do neural networks need activation functions?** Without them, all layers multiply into one matrix. Depth then adds cost and no ability.

**A layer maps 768 numbers to 3,072. What is the shape of its weight in PyTorch, and how many parameters does it have?** (3072, 768). That is 2,359,296 weights, and 3,072 more for the bias.

**How would you compute A B v for large A and B?** As A (B v). Two products with a vector instead of a product of two large matrices. For 1,000 × 1,000 that is 2 million multiplications instead of 1,001 million.

**Your code runs, all shapes fit, and the results are wrong. What do you suspect?** A square matrix that is transposed, or a product in the wrong order. I would test with sizes that are all different, so that a mistake cannot fit.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="rows are questions, columns are landing places">

Read a matrix in two ways. What is a row, and what is a column?

<div slot="answer">

A row is one question to the input: dot it with the vector and you get one output number. A column is where one unit vector lands. The result for any vector is a mix of the columns.

</div>
</recall-q>
<recall-q id="r2">

What does the product A B *do*, and which of the two runs first?

<div slot="answer">

It is the one matrix that does B and then A. Read from right to left, like nested calls. Its columns are the columns of B, pushed through A.

</div>
</recall-q>
<recall-q id="r3">

Four layers, each only a matrix. What are they worth, and what is missing?

<div slot="answer">

Exactly one matrix. An activation function between them is missing, such as ReLU, which turns negative numbers into 0.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="3b1b-linear-transformations,3b1b-matrix-multiplication,pytorch-nn-linear"></res-list>
