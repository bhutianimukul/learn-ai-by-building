---
id: 0-start/just-enough-numpy
title: Just enough NumPy
build: Three Python loops rewritten as one-line array operations, each timed against the loop it replaces.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["python-slicing", "python-comprehensions"]
widget: just-enough-numpy
sources:
  - NumPy 2.4 manual, NumPy quickstart | https://numpy.org/doc/2.4/user/quickstart.html | opened 2026-12-25
  - NumPy 2.4 manual, Broadcasting | https://numpy.org/doc/2.4/user/basics.broadcasting.html | opened 2026-12-25
  - NumPy 2.4 manual, Copies and views | https://numpy.org/doc/2.4/user/basics.copies.html | opened 2026-12-25
  - NumPy 2.4 manual, Indexing on ndarrays | https://numpy.org/doc/2.4/user/basics.indexing.html | opened 2026-12-25
  - NumPy 2.4 manual, NumPy: the absolute basics for beginners | https://numpy.org/doc/2.4/user/absolute_beginners.html | opened 2026-12-25
  - NumPy 2.4 manual, numpy.matmul | https://numpy.org/doc/2.4/reference/generated/numpy.matmul.html | opened 2026-12-25
  - NumPy 2.4 manual, numpy.einsum | https://numpy.org/doc/2.4/reference/generated/numpy.einsum.html | opened 2026-12-25
  - NumPy 2.0.0 release notes | https://numpy.org/doc/2.4/release/2.0.0-notes.html | 2024-06-16
  - NumPy 2.4.0 release notes | https://numpy.org/doc/2.4/release/2.4.0-notes.html | 2025-12-20
  - NumPy 2.5.0 release notes | https://numpy.org/doc/2.5/release/2.5.0-notes.html | 2026-06-21
  - NEP 51, Changing the representation of NumPy scalars | https://numpy.org/neps/nep-0051-scalar-representation.html | opened 2026-12-25
  - NEP 50, Promotion rules for Python scalars | https://numpy.org/neps/nep-0050-scalar-promotion.html | opened 2026-12-25
  - NumPy on PyPI, release history | https://pypi.org/project/numpy/ | opened 2026-12-25
  - Pyodide 314.0.8 package lock file | https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json | 2026-11-13
  - Mody, picoGPT gpt2.py | https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py | 2023-02-17
  - Mody, GPT in 60 Lines of NumPy | https://jaykmody.com/blog/gpt-from-scratch/ | 2023-01-30
  - Karpathy, nanoGPT model.py | https://github.com/karpathy/nanoGPT/blob/f08abb45bd2285627d17da16daea14dda7e7253e/model.py | 2023-06-14
  - Karpathy, min-char-rnn.py (gist) | https://gist.github.com/karpathy/d4dee566867f8291f086 | opened 2026-12-25
  - Karpathy, The spelled-out intro to language modeling: building makemore | https://www.youtube.com/watch?v=PaCmpygFfXo | 2022-09-07
  - PyTorch 2.16 docs, Broadcasting semantics | https://docs.pytorch.org/docs/2.16/notes/broadcasting.html | 2026-05-08
  - PyTorch 2.16 docs, torch.sum | https://docs.pytorch.org/docs/2.16/generated/torch.sum.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.from_numpy | https://docs.pytorch.org/docs/2.16/generated/torch.from_numpy.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.set_default_dtype | https://docs.pytorch.org/docs/2.16/generated/torch.set_default_dtype.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.tensor | https://docs.pytorch.org/docs/2.16/generated/torch.tensor.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.unsqueeze | https://docs.pytorch.org/docs/2.16/generated/torch.unsqueeze.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.Tensor.view | https://docs.pytorch.org/docs/2.16/generated/torch.Tensor.view.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.reshape | https://docs.pytorch.org/docs/2.16/generated/torch.reshape.html | opened 2026-12-25
  - PyTorch 2.16 docs, torch.matmul | https://docs.pytorch.org/docs/2.16/generated/torch.matmul.html | opened 2026-12-25
  - Harris et al., Array programming with NumPy (Nature 585, 357) | https://arxiv.org/abs/2006.10256 | 2020-06-18
  - Stanford CS231n, Python Numpy Tutorial | https://cs231n.github.io/python-numpy-tutorial/ | opened 2026-12-25
---

Almost every later lesson contains a line like `probs = exps / exps.sum(axis=1, keepdims=True)`. It is short because it hides two nested loops. This lesson teaches you to read and write such lines. An [[array]] is a grid of numbers with a [[shape]], and every operation on it is a loop you no longer write. What the maths means is left to module 1. Here you only need to know which numbers meet which.

## Predict

<predict-q id="p-axis" kind="number" answer="3">

A table called `scores` has 4 rows and 3 columns. NumPy writes that as the shape `(4, 3)`. You run `scores.sum(axis=0)`. How many numbers come back?

<div slot="reveal">

**3.** One total for each column.

`axis=0` names the first size in the shape, the 4. Summing along an axis makes that size disappear: `(4, 3)` becomes `(3,)`, which is how Python writes a tuple with one item.

It is tempting to answer 4, because "axis 0 is the rows" sounds like "one result per row". It is the other way round. **The axis you name is the one that is removed.** This is a very common NumPy bug, and it often raises no error at all.

</div>
</predict-q>

## Play

NumPy can do arithmetic on two arrays of different shapes. A shape lists one size for each direction of the grid, and each direction is called an [[axis]]. Where one array has size 1 along an axis, NumPy stretches it to fit the other. This is called [[broadcasting]]. It lets one line replace a loop, and it is also how a wrong shape slips through without an error.

The box starts with `(3, 1)` `+` `(4,)`: both are stretched. Everything below the two shapes is computed from what you type.

<np-shapes id="np-play"></np-shapes>

Two things to try:

1. `(4, 3)` `+` `(4,)`. It fails. Read the reason, and under it the error NumPy would print.
2. Change the second shape to `(4, 1)`. It works: the same four numbers, now standing as a column.

Now watch the rule one step at a time. The flow runs on whatever is in the two boxes.

<flow-player flow="np-broadcast" input-from="#np-play" title="Broadcasting, one axis at a time"></flow-player>

## The idea

### A grid of numbers with a shape

A NumPy array is a grid of numbers, all of the same type. Its **shape** says how many numbers there are along each axis. For a table, axis 0 runs down the rows and axis 1 runs across the columns.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="A grid with 2 rows and 3 columns holding 1 2 3 and 4 5 6. Its shape is (2, 3): rows first, then columns.">
  <text x="108" y="30" font-size="17" class="soft">3 columns</text>
  <path class="ink" d="M90 44 H228 V116 H90 Z M90 80 H228 M136 44 V116 M182 44 V116"/>
  <g font-size="22">
    <text x="107" y="70">1</text><text x="153" y="70">2</text><text x="199" y="70">3</text>
    <text x="107" y="106">4</text><text x="153" y="106">5</text><text x="199" y="106">6</text>
  </g>
  <text x="14" y="86" font-size="17" class="soft">2 rows</text>
  <text x="62" y="156" font-size="24">shape = (2, 3)</text>
  <path class="ink hl" d="M54 164 C110 170 180 160 232 166"/>
  <text x="50" y="190" font-size="17">rows first, then columns</text>
</svg>
</figure>

People also say **vector** for an array with one axis, **matrix** for two and [[tensor]] for any number.

Code calls NumPy `np`, after `import numpy as np`. `np.array([7, 8, 9])` has shape `(3,)`: one axis of 3 numbers, neither a row nor a column. `(3, 1)` is a table with 3 rows and 1 column. Same numbers, different behaviour, as Play showed.

### Loops you no longer write

<predict-q id="i-elementwise" kind="choice">

`a = np.array([1, 2, 3])`. What is `a * 2`?

- `[1, 2, 3, 1, 2, 3]`
- <span data-correct>`[2, 4, 6]`</span>
- An error

<div slot="reveal">

**`[2, 4, 6]`.** Every cell is multiplied. A plain Python list gives the first answer: `[1, 2, 3] * 2` repeats the list.

</div>
</predict-q>

Arithmetic on an array is applied to every cell, and two arrays of the same shape are paired cell by cell: `a + a` is `[2, 4, 6]`. This is called [[elementwise]] arithmetic.

The loop still runs, but inside NumPy, in compiled code. Replacing a Python loop with a whole-array operation is called [[vectorization]]. It is like SQL: `SELECT price * 2 FROM items` has no loop either, because the engine runs it. The comparison stops at planning: a database may reorder your query, and NumPy does exactly what you wrote, in your order.

### Which axis disappears

`sum`, `mean`, `max` and `argmax` (the position of the largest number) can work along one axis. The rule from Predict: write the shape, then cross out the size at the position you name.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Summing a 4 by 3 grid with axis 0 goes down the rows and collapses them: shape (4, 3) becomes (3,). The 4 is crossed out.">
  <path class="ink" d="M24 20 H126 V124 H24 Z M24 46 H126 M24 72 H126 M24 98 H126 M58 20 V124 M92 20 V124"/>
  <path class="ink hl" d="M41 28 L41 150 M34 141 L41 151 L48 141 M75 28 L75 150 M68 141 L75 151 L82 141 M109 28 L109 150 M102 141 L109 151 L116 141"/>
  <path class="ink" d="M24 158 H126 V184 H24 Z M58 158 V184 M92 158 V184"/>
  <text x="142" y="42" font-size="19">sum(axis=0)</text>
  <text x="142" y="68" font-size="17">goes DOWN the rows</text>
  <text x="142" y="90" font-size="17">and collapses them</text>
  <g font-size="22">
    <text x="142" y="132">(</text><text x="154" y="132">4</text><text x="168" y="132">, 3)</text>
  </g>
  <path class="ink no" d="M149 136 L172 112"/>
  <text x="142" y="178" font-size="22">→ (3,)</text>
  <text x="14" y="222" font-size="16">the axis you name is the one that goes</text>
</svg>
</figure>

Edit the numbers and watch them move. Rows are separated by `;`.

<div><label for="np-grid">Table</label> <input id="np-grid" type="text" value="1 2 3; 4 5 6; 7 8 9; 10 11 12" autocomplete="off" spellcheck="false"></div>

<flow-player flow="np-axis" input-from="#np-grid" title="sum along an axis, then divide by it"></flow-player>

The same calls as a table:

| Call | What it collapses | `(4, 3)` becomes |
|---|---|---|
| `x.sum(axis=0)` | the rows: one total per column | `(3,)` |
| `x.sum(axis=1)` | the columns: one total per row | `(4,)` |
| `x.sum(axis=1, keepdims=True)` | the same, but the axis stays with size 1 | `(4, 1)` |
| `x.sum()` | everything | a single number |

### Broadcasting

The rule you watched in Play: write the two shapes one above the other, **lined up on the right**. Two sizes fit if they are **equal, or one of them is 1**, and a missing size counts as 1. A 1 is stretched to match the other. Anything else is an error.

```
scores  (4, 3)
row     (   3)  → (4, 3)   copied down
totals  (   4)  → error    3 against 4
totals  (4, 1)  → (4, 3)   copied across
```

The last two lines hold the same four totals. Only the shape differs, and only one of them works. For the other, NumPy prints `operands could not be broadcast together with shapes (4,3) (4,)`. Line the two shapes in that message up on the right and find the pair that does not fit.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 196" role="img" aria-label="Dividing a (4, 3) table by one total per row. Shape (4,) is crossed out because 3 does not fit 4. Shape (4, 1) is right: the 1 stretches to 3.">
  <text x="12" y="26" font-size="17" class="soft">divide by one total per row</text>
  <text x="12" y="66" font-size="23">(4, 3) / (4,)</text>
  <path class="ink no" d="M6 62 L160 52"/>
  <text x="176" y="64" font-size="16">3 vs 4</text>
  <text x="12" y="118" font-size="23">(4, 3) / (4, 1)</text>
  <path class="ink hl" d="M10 128 C60 134 120 124 172 130"/>
  <text x="12" y="158" font-size="17">the 1 stretches to 3</text>
  <text x="12" y="184" font-size="17" class="soft">keepdims=True gives (4, 1)</text>
</svg>
</figure>

<predict-q id="i-broadcast" kind="choice">

`x` has shape `(5, 2)`. Which line subtracts from every row that row's own mean?

- `x - x.mean(axis=1)`
- <span data-correct>`x - x.mean(axis=1, keepdims=True)`</span>
- `x - x.mean(axis=0)`

<div slot="reveal">

**The second.** `x.mean(axis=1)` has shape `(5,)`, one mean per row. Under `(5, 2)` the 5 sits below the 2, so the first line is an error. `keepdims=True` makes it `(5, 1)`, and the 1 stretches across the 2 columns. The third line runs, and subtracts each **column's** mean: shape `(2,)` lines up with the columns.

</div>
</predict-q>

### Multiply and add with @

One more operation, and models spend most of their time in it.

Take two lists of the same length. Multiply the numbers in matching positions and add the results:

```
[1, 2, 3] and [4, 5, 6]
1*4 + 2*5 + 3*6  =  32
```

This is called a [[dot product]]. In NumPy it is `a @ b`. With two tables, `A @ B` takes the dot product of every row of `A` with every column of `B`, and puts each answer in a grid. That is [[matrix multiplication]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 180" role="img" aria-label="The shape rule for the at operator: (n, k) at (k, m) gives (n, m). The two inner sizes k must match, and they vanish.">
  <g font-size="26">
    <text x="12" y="52">(n,</text><text x="58" y="52">k</text><text x="74" y="52">)</text>
    <text x="96" y="52">@</text>
    <text x="132" y="52">(</text><text x="144" y="52">k</text><text x="160" y="52">, m)</text>
  </g>
  <path class="ink hl" d="M52 56 L78 30 M138 56 L164 30"/>
  <path class="ink hl" d="M66 24 Q108 -2 150 24"/>
  <text x="12" y="92" font-size="17">inner sizes must match,</text>
  <text x="12" y="114" font-size="17">and they vanish</text>
  <text x="12" y="152" font-size="26">→ (n, m)</text>
  <text x="130" y="150" font-size="16" class="soft">the outer sizes stay</text>
</svg>
</figure>

Its shape rule: `(n, k) @ (k, m)` gives `(n, m)`. The inner sizes must match, and they vanish.

Try it. Select a cell of the result to see the row and the column that made it. Then press **Swap A and B**.

<np-shapes id="np-at" start="(2, 3) @ (3, 4)"></np-shapes>

Swapped, the inner sizes are 4 and 2, and NumPy stops. Its message is long. Read the end of it: `(size 2 is different from 4)` gives the two inner sizes that should have matched.

`*` and `@` are different. `*` pairs cells up and keeps the grid. `@` multiplies and adds, and an axis goes away. With one axis on the right, `(n, k) @ (k,)` gives `(n,)`: one answer per row.

What a dot product measures is left to [module 1](#/l/1-neural-networks/vectors-and-dot-products). Here it is a loop, and you are about to delete it.

## Code along

Three steps, one loop each. Every cell holds a plain Python loop and an array version with gaps marked `____`. Fill the gaps and press **Run**. The check says what it saw, and the cell times both versions.

### Step 1: loop 1, scale and add

The numbers a model learns are called its weights. Training nudges every weight a small step: `w - lr * g`. `g` holds one number per weight, saying which way makes the model worse (module 1 explains where it comes from), and `lr` is a small step size.

<py-cell id="s1-loop1" title="Step 1 · scale and add" packages="numpy">
<script type="text/x-python" data-part="starter">
import time
import numpy as np

def ms(fn, times=1):                       # average milliseconds for one call of fn
    start = time.perf_counter()
    for _ in range(times):
        fn()
    elapsed = max(time.perf_counter() - start, 1e-9)    # a browser clock is coarse: never 0
    return elapsed * 1000 / times

def update_loop(w, g, lr):                 # w and g are Python lists
    out = []
    for i in range(len(w)):
        out.append(w[i] - lr * g[i])
    return out

def update_np(w, g, lr):                   # w and g are arrays
    return ____                            # the same arithmetic: no loop, no index

rng = np.random.default_rng(0)
w = rng.standard_normal(300_000)           # 300,000 weights
g = rng.standard_normal(300_000)           # one direction for each
w_list, g_list = w.tolist(), g.tolist()

t_loop = ms(lambda: update_loop(w_list, g_list, 0.1))
t_np = ms(lambda: update_np(w, g, 0.1), times=20)
print(f"loop   {t_loop:8.2f} ms")
print(f"numpy  {t_np:8.2f} ms")
print(f"about {t_loop / t_np:.0f} times faster")
</script>
<script type="text/x-python" data-part="solution">
import time
import numpy as np

def ms(fn, times=1):                       # average milliseconds for one call of fn
    start = time.perf_counter()
    for _ in range(times):
        fn()
    elapsed = max(time.perf_counter() - start, 1e-9)    # a browser clock is coarse: never 0
    return elapsed * 1000 / times

def update_loop(w, g, lr):                 # w and g are Python lists
    out = []
    for i in range(len(w)):
        out.append(w[i] - lr * g[i])
    return out

def update_np(w, g, lr):                   # w and g are arrays
    return w - lr * g                      # the same arithmetic: no loop, no index

rng = np.random.default_rng(0)
w = rng.standard_normal(300_000)           # 300,000 weights
g = rng.standard_normal(300_000)           # one direction for each
w_list, g_list = w.tolist(), g.tolist()

t_loop = ms(lambda: update_loop(w_list, g_list, 0.1))
t_np = ms(lambda: update_np(w, g, 0.1), times=20)
print(f"loop   {t_loop:8.2f} ms")
print(f"numpy  {t_np:8.2f} ms")
print(f"about {t_loop / t_np:.0f} times faster")
</script>
<script type="text/x-python" data-part="check">
_w = np.array([1.0, 2.0, 3.0])
_g = np.array([10.0, 0.0, -10.0])
_got = update_np(_w, _g, 0.1)
assert isinstance(_got, np.ndarray), f"update_np returned a {type(_got).__name__}, not an array. Do not build a list. Write the arithmetic on the whole arrays: w - lr * g."
assert _got.shape == (3,), f"The result should have the same shape as w, (3,). Yours is {_got.shape}."
assert np.allclose(_got, [0.0, 2.0, 4.0]), f"With w = [1, 2, 3], g = [10, 0, -10] and lr = 0.1 the answer is [0, 2, 4]. You returned {_got.tolist()}. Each weight moves against its direction: w - lr * g."
assert np.allclose(_w, [1.0, 2.0, 3.0]), "update_np changed w itself. Return a new array, w - lr * g, instead of using -= on w."
assert np.allclose(update_np(w[:5], g[:5], 0.1), update_loop(w_list[:5], g_list[:5], 0.1)), "update_np and update_loop disagree on the first five weights."
</script>
<div data-hint>Delete the <code>[i]</code> and the loop from <code>w[i] - lr * g[i]</code>. What is left works on whole arrays.</div>
<div data-hint><code>return w - lr * g</code>. <code>lr</code> is one number, so it is stretched to every cell, and the two arrays are paired cell by cell.</div>
</py-cell>

The ratio is measured on your machine and changes from run to run. In our browser runs the array version was tens of times faster, sometimes over a hundred. Read the order of magnitude, not the digits.

### Step 2: loop 2, one query against every row

A table `D` has one row per document, and `q` is one query row. You want one score per document: how alike is it to the query?

The score used all over this course is [[cosine similarity]]: the dot product of the two rows, divided by the length of each. The **length** of a row is the square root of the sum of its squares, so `[3, 4]` has length 5. The score is 1 when two rows point the same way, 0 when they share nothing and -1 when they point opposite ways.

If NumPy stops with a `ValueError`, its message names the shapes that did not fit. Hint 3 decodes it, here and in step 3.

<py-cell id="s2-loop2" title="Step 2 · cosine similarity with @ and axis" packages="numpy">
<script type="text/x-python" data-part="setup">
import time

def ms(fn, times=1):
    start = time.perf_counter()
    for _ in range(times):
        fn()
    elapsed = max(time.perf_counter() - start, 1e-9)
    return elapsed * 1000 / times
</script>
<script type="text/x-python" data-part="starter">
import numpy as np

def cosine_loop(D, q):                          # D: a list of rows.  q: one row
    q_len = sum(x * x for x in q) ** 0.5
    out = []
    for row in D:
        dot = 0.0
        for a, b in zip(row, q):
            dot += a * b                        # multiply matching positions, add up
        row_len = sum(x * x for x in row) ** 0.5
        out.append(dot / (row_len * q_len))
    return out

def cosine_np(D, q):                            # D: (n, k)   q: (k,)
    dots = ____                                 # (n, k) @ (k,) -> (n,)   one dot product per row
    row_len = np.sqrt((D * D).sum(axis=____))   # one length per ROW      -> (n,)
    q_len = np.sqrt((q * q).sum())              # a single number
    return dots / (row_len * q_len)

D = np.array([[1.0, 0.0],
              [0.0, 1.0],
              [3.0, 4.0]])
q = np.array([3.0, 4.0])
scores = cosine_np(D, q)
print(scores)
print("best row:", scores.argmax())             # argmax: the POSITION of the largest score

# The same thing on 2,000 rows of 64 numbers. ms() is the timer from step 1.
rng = np.random.default_rng(0)
big_D, big_q = rng.standard_normal((2000, 64)), rng.standard_normal(64)
D_list, q_list = big_D.tolist(), big_q.tolist()
t_loop = ms(lambda: cosine_loop(D_list, q_list))
t_np = ms(lambda: cosine_np(big_D, big_q), times=20)
print(f"loop {t_loop:.2f} ms   numpy {t_np:.2f} ms   about {t_loop / t_np:.0f} times faster")
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

def cosine_loop(D, q):                          # D: a list of rows.  q: one row
    q_len = sum(x * x for x in q) ** 0.5
    out = []
    for row in D:
        dot = 0.0
        for a, b in zip(row, q):
            dot += a * b                        # multiply matching positions, add up
        row_len = sum(x * x for x in row) ** 0.5
        out.append(dot / (row_len * q_len))
    return out

def cosine_np(D, q):                            # D: (n, k)   q: (k,)
    dots = D @ q                                # (n, k) @ (k,) -> (n,)   one dot product per row
    row_len = np.sqrt((D * D).sum(axis=1))      # one length per ROW      -> (n,)
    q_len = np.sqrt((q * q).sum())              # a single number
    return dots / (row_len * q_len)

D = np.array([[1.0, 0.0],
              [0.0, 1.0],
              [3.0, 4.0]])
q = np.array([3.0, 4.0])
scores = cosine_np(D, q)
print(scores)
print("best row:", scores.argmax())             # argmax: the POSITION of the largest score

# The same thing on 2,000 rows of 64 numbers. ms() is the timer from step 1.
rng = np.random.default_rng(0)
big_D, big_q = rng.standard_normal((2000, 64)), rng.standard_normal(64)
D_list, q_list = big_D.tolist(), big_q.tolist()
t_loop = ms(lambda: cosine_loop(D_list, q_list))
t_np = ms(lambda: cosine_np(big_D, big_q), times=20)
print(f"loop {t_loop:.2f} ms   numpy {t_np:.2f} ms   about {t_loop / t_np:.0f} times faster")
</script>
<script type="text/x-python" data-part="check">
_D = np.array([[1.0, 0.0], [0.0, 1.0], [3.0, 4.0]])
_q = np.array([3.0, 4.0])
try:
    _got = np.asarray(cosine_np(_D, _q))
except ValueError as _e:
    raise AssertionError(f"NumPy stopped with: {_e}\nTwo usual causes. (1) dots = D * q pairs cells up and keeps the (3, 2) grid. D @ q multiplies and adds, which leaves one number per row. (2) axis=0 collapses the ROWS and leaves one length per column. One length per row is axis=1.") from None
assert _got.shape == (3,), f"cosine_np should return one score per row: shape (3,). Yours has shape {_got.shape}. D * q is elementwise. Use D @ q."
assert np.allclose(_got, [0.6, 0.8, 1.0]), f"Expected [0.6, 0.8, 1.0]. You returned {np.round(_got, 3).tolist()}. Check that dots is D @ q, which is [3, 4, 25] here, and that row_len has one entry per row: [1, 1, 5]."
_S = np.array([[1.0, 0.0], [3.0, 4.0]])
_got2 = np.asarray(cosine_np(_S, _q))
assert _got2.shape == (2,) and np.allclose(_got2, [0.6, 1.0]), f"On a square table (2 rows, 2 columns) the answer should be [0.6, 1.0]. You returned {np.round(_got2, 3).tolist()}, and NumPy raised no error, because on a square table either axis gives 2 numbers. One length per ROW is axis=1."
</script>
<div data-hint><code>dots</code> is the table at the query: <code>D @ q</code>. Check the shapes: <code>(n, k) @ (k,)</code> gives <code>(n,)</code>.</div>
<div data-hint>You want one length per row, shape <code>(n,)</code>. The axis you name disappears, so name the columns: <code>axis=1</code>.</div>
<div data-hint>Did NumPy stop? Read the end of its message. <code>shapes (3,2) (3,)</code>: <code>dots</code> is still a (3, 2) grid, because you wrote <code>*</code>, which pairs cells up, where <code>@</code> was needed. <code>shapes (3,) (2,)</code>: the lengths were taken with <code>axis=0</code>, one per column instead of one per row. A message that starts with <code>matmul</code> and ends <code>(size 3 is different from 2)</code>: the two sides of <code>@</code> are in the wrong order. Write <code>D @ q</code>, so that the inner sizes are 2 and 2.</div>
</py-cell>

Check the scores by hand. `D @ q` is `[1*3 + 0*4, 0*3 + 1*4, 3*3 + 4*4] = [3, 4, 25]`. The row lengths are 1, 1 and 5, and the query's length is 5.

### Step 3: loop 3, turn every row of scores into probabilities

A language model reads and writes text in small pieces called [[tokens|token]]. It ends by giving every possible next token a score, which can be any number. To pick a token you need probabilities: positive numbers that add up to 1. [[Softmax]] makes them. Take `exp` of every score (now all are positive), then divide each row by its own total (now each row adds up to 1).

<catch-up id="python-comprehensions">

In this lesson: `[math.exp(x) for x in row]` builds a new list by applying `math.exp` to every item of `row`. It is the loop `np.exp(row)` replaces.

</catch-up>

<py-cell id="s3-loop3" title="Step 3 · softmax over each row" packages="numpy">
<script type="text/x-python" data-part="setup">
import time

def ms(fn, times=1):
    start = time.perf_counter()
    for _ in range(times):
        fn()
    elapsed = max(time.perf_counter() - start, 1e-9)
    return elapsed * 1000 / times
</script>
<script type="text/x-python" data-part="starter">
import math
import numpy as np

def softmax_loop(rows):                            # rows: a list of lists of scores
    out = []
    for row in rows:
        exps = [math.exp(x) for x in row]          # every score becomes a positive number
        total = sum(exps)
        out.append([e / total for e in exps])      # each one's share of the row's total
    return out

def softmax_np(S):                                 # S: (n, k)
    exps = np.exp(S)                               # (n, k)   exp of every cell
    totals = exps.sum(axis=____, keepdims=____)    # (n, 1)   one total per row
    return exps / totals                           # (n, k) / (n, 1) -> (n, k)

S = np.array([[2.0, 1.0, 0.0],
              [0.0, 0.0, 0.0]])
P = softmax_np(S)
print(np.round(P, 3))
print(P.sum(axis=1))                               # every row should add up to 1

# 2,000 rows of 100 scores. ms() is the timer from step 1.
rng = np.random.default_rng(0)
big = rng.standard_normal((2000, 100))
big_list = big.tolist()
t_loop = ms(lambda: softmax_loop(big_list))
t_np = ms(lambda: softmax_np(big), times=20)
print(f"loop {t_loop:.2f} ms   numpy {t_np:.2f} ms   about {t_loop / t_np:.0f} times faster")
</script>
<script type="text/x-python" data-part="solution">
import math
import numpy as np

def softmax_loop(rows):                            # rows: a list of lists of scores
    out = []
    for row in rows:
        exps = [math.exp(x) for x in row]          # every score becomes a positive number
        total = sum(exps)
        out.append([e / total for e in exps])      # each one's share of the row's total
    return out

def softmax_np(S):                                 # S: (n, k)
    exps = np.exp(S)                               # (n, k)   exp of every cell
    totals = exps.sum(axis=1, keepdims=True)       # (n, 1)   one total per row
    return exps / totals                           # (n, k) / (n, 1) -> (n, k)

S = np.array([[2.0, 1.0, 0.0],
              [0.0, 0.0, 0.0]])
P = softmax_np(S)
print(np.round(P, 3))
print(P.sum(axis=1))                               # every row should add up to 1

# 2,000 rows of 100 scores. ms() is the timer from step 1.
rng = np.random.default_rng(0)
big = rng.standard_normal((2000, 100))
big_list = big.tolist()
t_loop = ms(lambda: softmax_loop(big_list))
t_np = ms(lambda: softmax_np(big), times=20)
print(f"loop {t_loop:.2f} ms   numpy {t_np:.2f} ms   about {t_loop / t_np:.0f} times faster")
</script>
<script type="text/x-python" data-part="check">
# np.log undoes np.exp, so the exps of this table are exactly [[1, 1, 2], [1, 3, 4]].
_S = np.log(np.array([[1.0, 1.0, 2.0], [1.0, 3.0, 4.0]]))
try:
    _got = np.asarray(softmax_np(_S))
except ValueError as _e:
    raise AssertionError(f"NumPy stopped with: {_e}\nThe totals have shape (2,), and that cannot line up with the (2, 3) table: 2 sits under 3. Keep the summed axis as size 1, so the shapes are (2, 3) and (2, 1): keepdims=True.") from None
assert _got.shape == (2, 3), f"softmax_np should return the same shape as its input, (2, 3). Yours is {_got.shape}."
assert not (np.allclose(_got.sum(axis=0), 1.0) and not np.allclose(_got.sum(axis=1), 1.0)), "Each COLUMN adds up to 1, but each ROW should. axis=0 collapses the rows and gives one total per column. One total per row is axis=1."
assert np.allclose(_got, [[0.25, 0.25, 0.5], [0.125, 0.375, 0.5]]), f"Expected [[0.25, 0.25, 0.5], [0.125, 0.375, 0.5]]. You returned {np.round(_got, 3).tolist()}."
_Q = np.log(np.array([[1.0, 1.0, 2.0], [2.0, 2.0, 4.0], [1.0, 3.0, 4.0]]))
_got2 = np.asarray(softmax_np(_Q))
assert np.allclose(_got2.sum(axis=1), 1.0), f"On a square table your rows add up to {np.round(_got2.sum(axis=1), 3).tolist()}, not 1, and NumPy raised no error. Without keepdims=True the totals have shape (3,), which lines up with the COLUMNS of a (3, 3) table."
</script>
<div data-hint>One total per row means the columns are collapsed. Which axis is that for a shape <code>(n, k)</code>?</div>
<div data-hint><code>axis=1</code> gives shape <code>(n,)</code>. Dividing <code>(n, k)</code> by <code>(n,)</code> does not line up. <code>keepdims=True</code> makes it <code>(n, 1)</code>.</div>
<div data-hint>Did NumPy stop with <code>operands could not be broadcast together with shapes (2,3) (2,)</code>? Line them up on the right: 3 against 2. The totals need shape (2, 1), which is what <code>keepdims=True</code> gives.</div>
</py-cell>

The first row is `[0.665, 0.245, 0.09]`: the largest score took most of the 100%. Three equal scores get a third each.

Three loops are gone. Each became one line, built from four ideas: elementwise arithmetic, `axis`, broadcasting and `@`.

## Break it

<break-it id="b1">

**Experiment 1: forget `keepdims` on a square table.** `N` counts how often each of three words followed each of three words. Dividing every row by its total should turn counts into probabilities. This version leaves out `keepdims=True`.

<predict-q id="b1-p" kind="choice">

What will happen?

- An error, because `(3, 3)` and `(3,)` do not match
- It works: every row adds up to 1
- <span data-correct>It runs, and the rows do not add up to 1</span>
- Every number becomes 0

</predict-q>

<py-cell id="b1-cell" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

N = np.array([[1.0, 1.0, 2.0],
              [2.0, 2.0, 4.0],
              [1.0, 3.0, 4.0]])

P = N / N.sum(axis=1)                  # no keepdims
print(P)
print("rows add up to", P.sum(axis=1))

# The fix. Remove the two # marks and run again.
# P = N / N.sum(axis=1, keepdims=True)
# print("rows add up to", P.sum(axis=1))
</script>
</py-cell>

<div slot="why">

**No error, and wrong numbers.** The rows add up to 0.625, 1.25 and 1.125.

The row totals are `[4, 8, 8]`, with shape `(3,)`. Line the shapes up on the right:

```
N        (3, 3)
totals   (   3)       3 fits 3.  missing fits 3.
```

NumPy treats the totals as one **row** and copies it down. So column 0 was divided by 4, column 1 by 8 and column 2 by 8. With `keepdims=True` the totals have shape `(3, 1)`, one **column**, copied across, and each row is divided by its own total.

A shape works like a type signature, and a shape error is a type error found when the line runs. The comparison stops at broadcasting, which acts like a silent type conversion: this wrong shape was quietly made to fit.

On a `(4, 3)` table the same mistake raises an error. A square table hides it. That gives a testing rule: **when you test array code, give every axis a different size.**

</div>
</break-it>

<catch-up id="python-slicing">

In this lesson: `data[0:2]` means rows 0 and 1 of a table, exactly as `lst[0:2]` means items 0 and 1 of a list.

The card says a slice copies part of a list out. Keep that in mind: experiment 2 tests it on an array.

</catch-up>

<break-it id="b2">

**Experiment 2: change a slice.** You take the first two rows of a dataset as a batch, and subtract 1 from the batch.

<predict-q id="b2-p" kind="number" answer="0">

After the code runs, what is the first number of `data`, in row 0, column 0? It starts as 1.

</predict-q>

<py-cell id="b2-cell" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

data = np.array([[1.0, 2.0],
                 [3.0, 4.0],
                 [5.0, 6.0]])

batch = data[0:2]          # the first two rows
batch -= 1.0               # change the batch
print(batch)
print(data)                # did the dataset change?

# Try each of these in place of the line "batch = data[0:2]":
# batch = data[0:2].copy()       # an explicit copy
# batch = data[[0, 1]]           # picking rows with a list always copies
</script>
</py-cell>

<div slot="why">

**The first number of `data` is now 0.** The dataset changed.

A slice of an array is a [[view]]: a second window onto the same memory. Nothing was copied, so slicing a huge array costs nothing, and writing through the window writes to the original.

| Shares memory with `a` (a view) | A new array (a copy) |
|---|---|
| a slice: `a[0:2]` | rows picked by a list: `a[[0, 1]]` |
| | arithmetic: `a - 1.0` |
| | `a.copy()` |

`batch -= 1.0` writes into existing memory. `batch = batch - 1.0` would have made a new array and left `data` alone.

This surprises Python programmers, because slicing a **list** copies, as the Python slices card above says. Both are true: a list slice is a copy, and an array slice is a view. An array slice is closer to `b = a`, two names for one object. The comparison stops there, because a view can cover only part of the data.

</div>
</break-it>

## In real models

What you practised is the working vocabulary of model code. To see that, open a complete GPT-2 written in NumPy: `gpt2.py` from Jay Mody's picoGPT, 121 lines including comments. It loads the weights OpenAI released and produces text. These are its key lines.

| What the model does | The line in picoGPT | What you used for it |
|---|---|---|
| Turn token ids into rows of numbers | [`x = wte[inputs] + wpe[range(len(inputs))]`](https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py#L75) | a list of ids in the brackets picks one row for each, then elementwise `+` |
| One layer: multiply by a table, add an offset | [`return x @ w + b`](https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py#L21) | `@`, then broadcasting `(m, out) + (out,)` |
| Scores into probabilities | [`return exp_x / np.sum(exp_x, axis=-1, keepdims=True)`](https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py#L10) | step 3, with `axis=-1` |
| Attention: score every token against every token | [`return softmax(q @ k.T / np.sqrt(q.shape[-1]) + mask) @ v`](https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py#L35) | `@`, a shape, broadcasting, and `.T`, which swaps rows and columns |
| Choose the next token | [`next_id = np.argmax(logits[-1])`](https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py#L91) | the last row, then `argmax` |

Read from top to bottom, the table is the whole journey of a prompt. A list of `n` token ids picks `n` rows, shape `(n, width)`. Layers and attention transform those rows and keep that shape. The last step multiplies by a table to give one score for every token in the vocabulary, shape `(n, vocabulary size)`. Softmax turns each row of scores into probabilities, and the last row decides the next token.

`wte` is the token [[embedding table]]: one row of numbers for each token id. Picking rows with a list is practised in Go deeper. `axis=-1` means "the last axis", just as `lst[-1]` is the last item of a list. [[Logits|logits]] is the usual name for the raw scores before softmax. You do not yet know why attention multiplies `q` by `k.T`; that is module 3. But you can already say what shape comes out. The author's own comment on that function is a shape rule: `# [n_q, d_k], [n_k, d_k], [n_k, d_v], [n_q, n_k] -> [n_q, d_v]`.

What lasts:

- **Other libraries copied this design.** Much training code is written in PyTorch, where the array is called a [[tensor]]. PyTorch's documentation says: "Many PyTorch operations support NumPy's broadcasting semantics." Karpathy's note under his makemore video says of `torch.tensor` and `numpy.array`: "Their design (e.g. broadcasting, data types, etc.) is so similar that practicing one is basically practicing the other", and warns that function names and arguments can differ.
- **The same lines appear in PyTorch with more axes.** The written-out version of attention in Karpathy's nanoGPT is [`att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))`](https://github.com/karpathy/nanoGPT/blob/f08abb45bd2285627d17da16daea14dda7e7253e/model.py#L67) followed by [`att = F.softmax(att, dim=-1)`](https://github.com/karpathy/nanoGPT/blob/f08abb45bd2285627d17da16daea14dda7e7253e/model.py#L69). It is the picoGPT line again. The arrays have four axes instead of two, the last two follow the `@` rule, and `axis` is spelled `dim`.
- **Shape comments are how this code is read.** Both files annotate lines with shapes, for example `# (B, nh, T, T) x (B, nh, T, hs) -> (B, nh, T, hs)` in nanoGPT. When you read model code, read the shapes first and the arithmetic second.
- **Some loops stay.** Karpathy's older NumPy script `min-char-rnn.py` has a Python loop over characters, because each step needs the previous step's result: [`hs[t] = np.tanh(np.dot(Wxh, xs[t]) + np.dot(Whh, hs[t-1]) + bh)`](https://gist.github.com/karpathy/d4dee566867f8291f086#file-min-char-rnn-py-L40). Inside the loop, every line is an array operation. `np.dot` is the older spelling of `@`.

<right-now checked="2026-12-25">

**What runs the cells on this page.** Pyodide 314.0.8, which is Python 3.14.2 with NumPy 2.4.6 (released 18 May 2026). The newest NumPy on PyPI is 2.5.5 (15 November 2026), and 2.6.0rc1 is in testing (8 December 2026).

**Where NumPy 2 differs from older tutorials.**

- A single number shows its type when echoed: "Scalars are now printed as `np.float64(3.0)` rather than just `3.0`" (2.0 release notes). This applies to the echo form (`repr`): `print(x)` still shows `3.0`, and `print([x])` shows `[np.float64(3.0)]`.
- A plain Python number takes the array's precision: a `float32` array times `2.0` stays `float32`. NumPy's own scalars now count: a `float32` array plus `np.float64(1)` gives `float64` (NumPy 1 kept `float32`). This is NEP 50, adopted in 2.0.
- "The default NumPy integer is now 64-bit on all 64-bit systems" (2.0 release notes). The Python on this page is a 32-bit build, so here `np.arange(5).dtype` prints `int32`. On a laptop it prints `int64`.
- `reshape` lost its old `newshape=` argument in 2.4. Pass the shape directly, as this lesson does.
- NumPy 2.5 added `descending=True` to `np.sort` and `np.argsort`. The cells here run 2.4.6, which does not have it, so this lesson reverses with `[::-1]`.

**PyTorch.** The stable documentation is for 2.16, and 2.16.0 was published on 17 December 2026. Its default decimal type is `float32`, where NumPy's is `float64`.

Sources: [Pyodide 314.0.8 lock file](https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json) · [NumPy on PyPI](https://pypi.org/project/numpy/) · [NumPy 2.0.0 notes](https://numpy.org/doc/2.4/release/2.0.0-notes.html) · [NEP 51](https://numpy.org/neps/nep-0051-scalar-representation.html) · [NEP 50](https://numpy.org/neps/nep-0050-scalar-promotion.html) · [NumPy 2.4.0 notes](https://numpy.org/doc/2.4/release/2.4.0-notes.html) · [NumPy 2.5.0 notes](https://numpy.org/doc/2.5/release/2.5.0-notes.html) · [PyTorch 2.16: broadcasting](https://docs.pytorch.org/docs/2.16/notes/broadcasting.html) · [PyTorch 2.16: default dtype](https://docs.pytorch.org/docs/2.16/generated/torch.set_default_dtype.html)

</right-now>

**What to do with this as an engineer**

1. Write the shape at the end of every line that changes it, as picoGPT does. Most shape bugs are found while writing the comment.
2. Test array code on shapes where every axis has a different size, such as `(2, 3)` or `(2, 3, 5)`. Square test data hides wrong axes and missing `keepdims`.
3. When a total or a mean is going to be used against the array it came from, write `keepdims=True`.
4. When something is wrong, print `.shape` and `.dtype` before you print any values.

## Go deeper

### Making arrays and changing their shape

The core of the lesson made arrays from nested lists. These are the other ways you will meet in model code.

<py-cell id="d-make" title="Ways to make an array" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

a = np.array([[1, 2, 3],
              [4, 5, 6]])          # from nested lists
print(a.shape, a.ndim, a.size)     # sizes per axis, number of axes, number of cells

print(np.zeros((2, 3)))            # a grid of 0.0, shape given as a tuple
print(np.ones(4))                  # four 1.0
print(np.arange(5))                # like range(5)
print(np.linspace(0, 1, 5))        # 5 evenly spaced numbers from 0 to 1

rng = np.random.default_rng(0)     # random numbers with a seed: the same ones on every run
print(rng.standard_normal((2, 3)).shape)

print(np.array([1.0, 2.5]).dtype)  # every cell has the same type: float64 here
</script>
</py-cell>

The type of the cells is the array's [[dtype]]. `float64` is a decimal number stored in 64 bits.

Three ways to change a shape and keep the numbers. `reshape` keeps the reading order and moves the line breaks; one size may be `-1`, meaning "work this one out". `.T` swaps rows and columns. `v[:, None]` adds an axis of size 1, so `(3,)` becomes `(3, 1)`: the shape `keepdims=True` gives a row total.

<py-cell id="d-shape" title="Exercise · shape, reshape, .T" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

a = np.arange(12)               # 0, 1, 2, ... 11
print(a.shape)

t = a.reshape(____, ____)       # 3 rows, 4 columns
print(t)
print(t.shape, t.ndim, t.size)

flat = t.reshape(-1)            # -1 means "work this size out": back to one axis of 12
swapped = t.____                # rows become columns
print(flat.shape, swapped.shape)
print(swapped[0])
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

a = np.arange(12)               # 0, 1, 2, ... 11
print(a.shape)

t = a.reshape(3, 4)             # 3 rows, 4 columns
print(t)
print(t.shape, t.ndim, t.size)

flat = t.reshape(-1)            # -1 means "work this size out": back to one axis of 12
swapped = t.T                   # rows become columns
print(flat.shape, swapped.shape)
print(swapped[0])
</script>
<script type="text/x-python" data-part="check">
assert isinstance(t, np.ndarray), "t should be an array. Use a.reshape(3, 4)."
assert t.shape != (4, 3), "t has shape (4, 3): 4 rows and 3 columns. A shape lists rows first, so 3 rows and 4 columns is reshape(3, 4)."
assert t.shape == (3, 4), f"t should have shape (3, 4). Yours is {t.shape}."
assert isinstance(flat, np.ndarray) and flat.shape == (12,), f"flat should have shape (12,): one axis of 12. Yours is {np.shape(flat)}. Leave that line as t.reshape(-1). reshape(1, 12) would be a table with one row, which is a different shape."
assert isinstance(swapped, np.ndarray) and swapped.shape == (4, 3), f"swapped should have shape (4, 3). Yours is {np.shape(swapped)}. t.T swaps the two axes."
assert swapped[0].tolist() == [0, 4, 8], f"The first row of swapped should be the first COLUMN of t: [0, 4, 8]. Yours is {swapped[0].tolist()}. reshape(4, 3) keeps the reading order 0, 1, 2, ... and only moves the line breaks. Only .T swaps rows and columns."
</script>
<div data-hint><code>reshape</code> takes the new sizes in the same order as a shape: rows, then columns.</div>
<div data-hint>Swapping rows and columns is the attribute <code>.T</code>, with no brackets.</div>
</py-cell>

Look at the last printed line. `reshape(4, 3)` and `.T` both give shape `(4, 3)`, with different numbers in different places. Mixing them up is a bug no shape check will catch.

### Picking cells, rows and columns

Square brackets take one entry per axis, separated by a comma: the row first, then the column. A slice works as it does on a list, and a bare `:` means "all of them", so `a[:, 0]` is "all rows, column 0".

| You write | You get | Shape, if `a` is `(4, 3)` |
|---|---|---|
| `a[1, 2]` | the cell in row 1, column 2 | a single number |
| `a[1]` | row 1 | `(3,)` |
| `a[:, 0]` | column 0 | `(4,)` |
| `a[1:3]` | rows 1 and 2 | `(2, 3)` |
| `a[[3, 0, 3]]` | rows 3, 0 and 3, picked by a list | `(3, 3)` |
| `a[a > 2]` | every cell where the test is true | one axis |

The fifth line matters most for this course. A language model keeps a table with one row of numbers per [[token]] id, called an [[embedding table]], and turns ids into rows with exactly `table[ids]`.

In the cell below, the numbers are chosen so you can see where each one came from: row 2, column 1 holds `2.1`.

<py-cell id="d-index" title="Exercise · indexing, and a lookup by a list of ids" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

E = np.array([[0.0, 0.1, 0.2],     # row 0: the numbers for token id 0
              [1.0, 1.1, 1.2],     # row 1
              [2.0, 2.1, 2.2],     # row 2
              [3.0, 3.1, 3.2]])    # row 3            shape (4, 3)

cell = E[2, 1]            # row 2, column 1
col = E[____]             # every row, column 0        -> shape (4,)
ids = [3, 0, 3]           # three token ids
X = E[____]               # one row of E for each id   -> shape (3, 3)

print(cell)
print(col)
print(X)
print(E[1:3])             # a slice: rows 1 and 2
print(E[E > 3.05])        # a test in the brackets keeps the cells where it is true
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

E = np.array([[0.0, 0.1, 0.2],     # row 0: the numbers for token id 0
              [1.0, 1.1, 1.2],     # row 1
              [2.0, 2.1, 2.2],     # row 2
              [3.0, 3.1, 3.2]])    # row 3            shape (4, 3)

cell = E[2, 1]            # row 2, column 1
col = E[:, 0]             # every row, column 0        -> shape (4,)
ids = [3, 0, 3]           # three token ids
X = E[ids]                # one row of E for each id   -> shape (3, 3)

print(cell)
print(col)
print(X)
print(E[1:3])             # a slice: rows 1 and 2
print(E[E > 3.05])        # a test in the brackets keeps the cells where it is true
</script>
<script type="text/x-python" data-part="check">
assert np.ndim(cell) == 0 and np.isclose(cell, 2.1), "cell should be the single number 2.1, in row 2, column 1. Leave that line as E[2, 1]: the row comes first."
assert np.shape(col) == (4,), f"col should have shape (4,): one number from each of the 4 rows. Yours has shape {np.shape(col)}. E[0] is ROW 0. For a column, put : in the row position: E[:, 0]."
assert np.allclose(col, [0.0, 1.0, 2.0, 3.0]), f"col should be [0.0, 1.0, 2.0, 3.0], the first number of every row. You got {np.asarray(col).tolist()}."
assert np.shape(X) == (3, 3), f"X should have shape (3, 3): three ids, three numbers for each. Yours has shape {np.shape(X)}. Put the whole list in the brackets: E[ids]."
assert np.allclose(X, [[3.0, 3.1, 3.2], [0.0, 0.1, 0.2], [3.0, 3.1, 3.2]]), f"X should be rows 3, 0 and 3 of E, in that order. You got {np.asarray(X).tolist()}."
</script>
<div data-hint>One entry per axis, separated by a comma: <code>E[row, column]</code>. "Every row" is a bare colon.</div>
<div data-hint>The column: <code>E[:, 0]</code>.</div>
<div data-hint>A list in the brackets picks one row per item, repeats included: <code>E[ids]</code>.</div>
</py-cell>

`E[ids]` is how a model starts work on your prompt: token ids in, one row of numbers per token out. Id 3 appears twice, so its row appears twice.

### How an array is stored

An array is two things: one flat block of memory holding the numbers back to back, and a small header that says how to read it. The header holds the shape, the dtype, and the **strides**: how many bytes to step in memory to move one place along each axis.

<py-cell id="d0-strides" title="One block of memory, several ways to read it" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

a = np.arange(12, dtype=np.float64)     # 12 numbers, 8 bytes each, in one block
t = a.reshape(3, 4)

print(t.strides)             # (32, 8): next row is 32 bytes on, next column is 8 bytes on
print(t.T.strides)           # (8, 32): the same block, read the other way round
print(t[:, ::2].strides)     # (32, 16): every second column

print(np.shares_memory(a, t), np.shares_memory(a, t.T))     # views: nothing was copied
print(np.shares_memory(a, t[[0, 2]]))                       # rows picked by a list: a copy
print(np.shares_memory(a, t.T.reshape(-1)))                 # reshape after .T: had to copy
</script>
</py-cell>

This explains the view from Break it, experiment 2, and tells you what else is a view.

- **A slice is a view** because any slice can be described by a new start, shape and strides over the same block. The NumPy manual puts it this way: "Views are created when elements can be addressed with offsets and strides in the original array. Hence, basic indexing always creates views."
- **`.T` is a view.** It swaps the two strides. No number moves.
- **`reshape` is a view when it can be.** After `.T` the numbers are no longer in reading order in memory, so flattening has to copy them. The last line of the cell prints `False`.
- **Picking rows with a list or a test copies.** Rows 3, 0, 3 cannot be described by one start and one step. The manual: "Advanced indexing always returns a *copy* of the data".

The whole list in one place:

| Gives a view (shares memory) | Gives a new array |
|---|---|
| a slice: `a[0:2]`, `a[:, 0]`, `a[0]` | a list or a test in the brackets: `a[[0, 1]]`, `a[a > 0]` |
| `a.T`, and usually `a.reshape(...)` | arithmetic: `a - 1.0`, `a * 2` |
| | `a.copy()` |

To find out whether two arrays share memory, use `np.shares_memory(a, b)`. To be sure they do not, call `.copy()`.

### dtype, memory and float32

Every cell of an array takes the same number of bytes, so memory is plain arithmetic: number of cells times bytes per cell.

A real case. An embedding table for 50,000 tokens with 768 numbers each, stored as `float32` (4 bytes):

```
50,000 × 768       = 38,400,000 cells
38,400,000 × 4     = 153,600,000 bytes  =  153.6 MB
the same as float64 (8 bytes)            =  307.2 MB
```

<py-cell id="d1-memory" title="Exercise · how many megabytes?" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def megabytes(shape, dtype):
    cells = 1
    for size in shape:
        cells = ____                                   # cells so far, times this axis
    return cells * np.dtype(dtype).itemsize / 1_000_000    # itemsize: bytes per cell

print(megabytes((50_000, 768), np.float32))
print(megabytes((50_000, 768), np.float64))
print(megabytes((10_000, 10_000, 768), np.float32))   # see "The broadcasting rule in full"
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

def megabytes(shape, dtype):
    cells = 1
    for size in shape:
        cells = cells * size                           # cells so far, times this axis
    return cells * np.dtype(dtype).itemsize / 1_000_000    # itemsize: bytes per cell

print(megabytes((50_000, 768), np.float32))
print(megabytes((50_000, 768), np.float64))
print(megabytes((10_000, 10_000, 768), np.float32))   # see "The broadcasting rule in full"
</script>
<script type="text/x-python" data-part="check">
_got = megabytes((50_000, 768), np.float32)
assert abs(_got - 153.6) < 1e-6, f"A (50000, 768) float32 array is 38,400,000 cells of 4 bytes: 153.6 MB. You returned {_got}. The number of cells is the PRODUCT of the sizes: cells * size."
assert abs(megabytes((2, 3), np.float64) - 0.000048) < 1e-12, f"A (2, 3) float64 array is 6 cells of 8 bytes: 48 bytes, or 0.000048 MB. You returned {megabytes((2, 3), np.float64)}."
assert megabytes((2, 3), np.float32) * 1_000_000 == np.zeros((2, 3), dtype=np.float32).nbytes, "Your answer should match the array's own .nbytes."
</script>
<div data-hint>The number of cells is the product of the sizes: 50,000 times 768.</div>
</py-cell>

The price of fewer bytes is fewer digits. NumPy reports 6 reliable decimal digits for `float32` and 15 for `float64` (the first line the next cell prints). PyTorch uses `float32` by default: half the bytes, so half the memory. [Quantization](#/l/7-inference/quantization) in module 7 is about going smaller still.

<py-cell id="d2-float32" title="float32 against float64" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

print(np.finfo(np.float32).precision, np.finfo(np.float64).precision)    # reliable decimal digits

x64 = np.array([0.1, 0.2, 0.3])          # float64 unless you say otherwise
x32 = x64.astype(np.float32)             # a converted copy
print(x64.dtype, x64.nbytes, "bytes")
print(x32.dtype, x32.nbytes, "bytes")

print(float(x32[0]))                     # the nearest float32 to 0.1, shown in full
print((x32 * 2.0).dtype)                 # a Python number does not widen a float32
print((x32 + x64).dtype)                 # mixing two arrays gives the wider type

big = np.float32(16_777_216)             # 2 to the power 24
print(big + np.float32(1) == big)        # float32 cannot count past this in steps of 1
</script>
</py-cell>

Two things to take from the output. First, `x32 + x64` is `float64`: one stray `float64` array in a `float32` pipeline doubles the memory of everything after it, without an error. Second, the last line prints `True`. Adding 1 to 16,777,216 in `float32` changes nothing, because `float32` has run out of digits. A running total of many small numbers kept in `float32` can stop growing for the same reason.

### The broadcasting rule in full

The rule from The idea, as an algorithm you can run in your head.

1. Take the two shapes. If one is shorter, put 1s on its **left** until both have the same length.
2. For each position, compare the two sizes. Equal: keep it. One of them is 1: take the other. Otherwise: stop with an error.
3. The sizes you kept are the shape of the result.

The NumPy manual gives a four-axis case, which works the same way:

```
A      (4d array):  8 x 1 x 6 x 1
B      (3d array):      7 x 1 x 5
Result (4d array):  8 x 7 x 6 x 5
```

Step 1 turns B into `1 x 7 x 1 x 5`. Then, position by position: 8 and 1 give 8, 1 and 7 give 7, 6 and 1 give 6, 1 and 5 give 5.

The 1s go on the left and never on the right. That asymmetry is the whole reason `(4, 3) + (3,)` works and `(4, 3) + (4,)` does not, and why per-row numbers need `keepdims=True` or `[:, None]` while per-column numbers do not.

**Stretching is free, but the result is real.** NumPy does not copy the stretched array. The manual calls the stretching "only conceptual". The result, however, is a full array. That is how broadcasting can exhaust memory. Suppose you want the difference between every one of 10,000 rows of `A` and every one of 10,000 rows of `B`, each 768 numbers long:

```
A[:, None, :]    (10000,     1, 768)
B[None, :, :]    (    1, 10000, 768)
difference       (10000, 10000, 768)   76.8 billion float32 cells  =  307,200 MB
```

One line, no error until memory runs out. The scores `A @ B.T` have shape `(10000, 10000)`: 400 MB. Before you broadcast two big arrays against each other, write the result shape and multiply it out.

Optional viewing: Karpathy's makemore video has a chapter on the operation from Break it, experiment 1, in PyTorch, where the argument is spelled `keepdim`: ["efficiency! vectorized normalization of the rows, tensor broadcasting", at 36:17](https://www.youtube.com/watch?v=PaCmpygFfXo&t=2177s). Two later chapters cover what you built in steps 2 and 3: [a layer as matrix multiplication, at 1:13:53](https://www.youtube.com/watch?v=PaCmpygFfXo&t=4433s) and [the softmax, at 1:18:46](https://www.youtube.com/watch?v=PaCmpygFfXo&t=4726s).

### @ beyond two axes

Four cases cover everything you will meet.

| Shapes | Result | What happened |
|---|---|---|
| `(k,) @ (k,)` | a single number | a dot product |
| `(n, k) @ (k,)` | `(n,)` | one dot product per row |
| `(n, k) @ (k, m)` | `(n, m)` | every row against every column |
| `(b, n, k) @ (b, k, m)` | `(b, n, m)` | the same, done `b` times |

The last row is how models process many inputs at once. The manual's wording: an array with more than two axes "is treated as a stack of matrices residing in the last two indexes and broadcast accordingly". So the last two axes follow the `@` rule, and every axis in front of them follows the broadcasting rule. In nanoGPT's comment `(B, nh, T, T) x (B, nh, T, hs) -> (B, nh, T, hs)`, the `B, nh` in front are carried along, and `(T, T) @ (T, hs)` gives `(T, hs)`.

`np.dot(a, b)` is the same as `a @ b` for one and two axes, and you will see it in older code. For three or more axes the two differ, so use `@`. A single number is not allowed on either side of `@`: to scale an array, use `*`.

`@` is fast for a second reason beyond avoiding Python: the manual notes that it "uses an optimized BLAS library when possible". BLAS is a long-established set of low-level routines for this kind of arithmetic.

### Reading the two shape errors

Almost every NumPy error you will meet in this course is one of two messages. Both can be decoded with the rules above.

**From an elementwise operation:**

```
ValueError: operands could not be broadcast together with shapes (4,3) (4,)
```

The shapes are in the order of the operands. Line them up on the right and find the first pair that is neither equal nor 1: here 3 against 4. Then ask which array was meant to line up with which axis.

**From `@`:**

```
ValueError: matmul: Input operand 1 has a mismatch in its core dimension 0,
with gufunc signature (n?,k),(k,m?)->(n?,m?) (size 2 is different from 3)
```

The signature in the middle is the shape rule from this lesson, `(n, k), (k, m) -> (n, m)`. A question mark marks a size that may be missing, for arrays with one axis. "Input operand 1" is the second array, because counting starts at 0. "Core dimension 0" is the first letter of its part of the signature, which is `k`. So the message says: the second array's `k` is 2, and the first array's `k` was 3. This is what `np.ones((2, 3)) @ np.ones((2, 3))` prints. The fix is usually a missing `.T`.

### `*` where you meant `@`

A third way to break it, beside the two in Break it. `X` holds 2 inputs of 3 numbers each. `W` is a table that should turn 3 numbers into 2.

<predict-q id="d-star-p" kind="choice">

What does `X * W` give, for shapes `(2, 3)` and `(3, 2)`?

- An array of shape `(2, 2)`
- An array of shape `(2, 3)`
- An array of shape `(3, 3)`
- <span data-correct>An error</span>

<div slot="reveal">

**An error.** Run the cell to read it.

</div>
</predict-q>

<py-cell id="d-star-at" title="* where @ was meant" packages="numpy" expect-error>
<script type="text/x-python" data-part="starter">
import numpy as np

X = np.ones((2, 3))          # 2 inputs, 3 numbers each
W = np.ones((3, 2))          # turns 3 numbers into 2

out = X * W                  # meant: X @ W
print(out.shape)

# After you fix the line above, remove the # marks below and run again.
# A = np.array([[1, 2], [3, 4]])
# print(A * A)               # no error
# print(A @ A)               # no error either, and different numbers
</script>
</py-cell>

`ValueError: operands could not be broadcast together with shapes (2,3) (3,2)`

Line the two shapes up on the right: 3 against 2, not equal, and neither is 1. The word "broadcast" says an elementwise operation was attempted, so ask: did I mean `@`?

Change `*` to `@`. The inner sizes, 3 and 3, vanish, and the result has shape `(2, 2)`.

The error was the lucky case. With two square tables, `A * A` and `A @ A` both run and give different numbers: `[[1, 4], [9, 16]]` against `[[7, 10], [15, 22]]`. The defence is the one from Break it, experiment 1: test with a different size on every axis, and write the shape you expect next to each line.

### A method for shape bugs

When a result is wrong and there is no error, work in this order.

1. **Print shapes, not values.** `print(x.shape, x.dtype)` after each line. A wrong shape is visible at once; wrong values in a grid of 50,000 numbers are not.
2. **Write the expected shape as a comment** at the end of each line, then compare with what was printed. The first line where they differ holds the bug.
3. **Shrink the data** until you can do it by hand: 2 rows, 3 columns, small whole numbers.
4. **Make every axis a different size.** If the bug turns into an error, it was a wrong axis or a missing `keepdims`.
5. **Assert what must be true**: `assert probs.shape == scores.shape`, `assert np.allclose(probs.sum(axis=-1), 1.0)`. Leave the asserts in.
6. **Check for shared memory** if a value changed that you did not touch: `np.shares_memory(a, b)`.

Use `np.allclose(a, b)` to compare decimal arrays, never `==`. Two correct computations done in a different order differ in the last digit.

### Stable softmax

Step 3 has a flaw. `np.exp(1000.0)` is too large for a `float64`, so it becomes `inf`, and `inf / inf` is `nan` ("not a number"). One large score turns a whole row into `nan`.

The fix is one line, and it uses `keepdims` again: subtract the largest score of each row from that row first. The result does not change. In small steps, for one row with largest score $c$:

$$\frac{e^{x_i - c}}{\sum_j e^{x_j - c}} = \frac{e^{x_i} / e^{c}}{\sum_j e^{x_j} / e^{c}} = \frac{e^{x_i}}{\sum_j e^{x_j}}$$

Subtracting $c$ divides every term by the same number $e^c$, on the top and on the bottom, so it cancels. After the subtraction the largest score in each row is 0, and `exp(0)` is 1, so nothing can overflow. picoGPT's softmax does exactly this: `exp_x = np.exp(x - np.max(x, axis=-1, keepdims=True))`.

<py-cell id="d3-softmax" title="Exercise · a softmax that survives large scores" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def softmax_naive(S):
    with np.errstate(over="ignore", invalid="ignore"):     # keep NumPy quiet about the overflow
        exps = np.exp(S)
        return exps / exps.sum(axis=-1, keepdims=True)

def softmax(S):
    S = S - S.max(axis=____, keepdims=____)     # the largest score in every row becomes 0
    exps = np.exp(S)
    return exps / exps.sum(axis=-1, keepdims=True)

big = np.array([[1000.0, 1001.0, 1002.0],
                [0.0, 1.0, 2.0]])
print(softmax_naive(big))
print(np.round(softmax(big), 3))
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

def softmax_naive(S):
    with np.errstate(over="ignore", invalid="ignore"):     # keep NumPy quiet about the overflow
        exps = np.exp(S)
        return exps / exps.sum(axis=-1, keepdims=True)

def softmax(S):
    S = S - S.max(axis=-1, keepdims=True)       # the largest score in every row becomes 0
    exps = np.exp(S)
    return exps / exps.sum(axis=-1, keepdims=True)

big = np.array([[1000.0, 1001.0, 1002.0],
                [0.0, 1.0, 2.0]])
print(softmax_naive(big))
print(np.round(softmax(big), 3))
</script>
<script type="text/x-python" data-part="check">
_big = np.array([[1000.0, 1001.0, 1002.0], [0.0, 1.0, 2.0]])
try:
    with np.errstate(over="ignore", invalid="ignore"):
        _got = np.asarray(softmax(_big))
except ValueError as _e:
    raise AssertionError(f"NumPy stopped with: {_e}\nThe row maximums must have shape (2, 1) to be subtracted from a (2, 3) table: keepdims=True.") from None
assert _got.shape == (2, 3), f"softmax should return the same shape as its input, (2, 3). Yours is {_got.shape}."
assert not np.isnan(_got).any(), "The result contains nan. Subtract each ROW's largest score: S.max(axis=-1, keepdims=True). axis=0 takes each COLUMN's largest instead. That leaves the second row near -1000, every exp in it becomes 0, and the row is 0 / 0."
assert np.allclose(_got[1], [0.09003057, 0.24472847, 0.66524096]), f"Expected each row to be about [0.09, 0.245, 0.665]. You returned {np.round(_got, 3).tolist()}."
_sq = np.array([[1.0, 2.0], [3.0, 5.0]])
assert np.allclose(softmax(_sq).sum(axis=1), 1.0) and np.allclose(softmax(_sq), softmax_naive(_sq)), "On a square table your result differs from the plain softmax. Without keepdims=True the row maximums have shape (2,) and are subtracted from the columns."
</script>
<div data-hint>The largest score <em>of each row</em>: which axis has to disappear?</div>
<div data-hint><code>S.max(axis=-1, keepdims=True)</code> has shape <code>(n, 1)</code>, so it lines up with every row. Without <code>keepdims</code> NumPy stops with <code>shapes (2,3) (2,)</code>.</div>
</py-cell>

The naive version prints a row of `nan`. The `np.errstate` line only silences the warning NumPy gives about the overflow.

### Top k, where, and picking one cell per row

Three small tools that later lessons use constantly.

**`argsort` gives positions, smallest first.** For the best `k` matches, reverse it and take the front.

<py-cell id="d4-topk" title="Exercise · the k best rows" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def top_k(scores, k):
    order = np.argsort(scores)       # positions that would sort scores, smallest first
    return order[____][:k]           # largest first, then keep k

scores = np.array([0.2, 0.9, 0.1, 0.5])
print(np.argsort(scores))
best = top_k(scores, 2)
print(best, scores[best])
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

def top_k(scores, k):
    order = np.argsort(scores)       # positions that would sort scores, smallest first
    return order[::-1][:k]           # largest first, then keep k

scores = np.array([0.2, 0.9, 0.1, 0.5])
print(np.argsort(scores))
best = top_k(scores, 2)
print(best, scores[best])
</script>
<script type="text/x-python" data-part="check">
_s = np.array([0.2, 0.9, 0.1, 0.5])
_got = np.asarray(top_k(_s, 2)).tolist()
assert _got != [2, 0], "You returned [2, 0], the positions of the two SMALLEST scores. argsort sorts from small to large. Reverse it with [::-1] before taking the first k."
assert _got != [3, 1], "You returned [3, 1]: the right two rows, but the best one should come first. Reverse first, then cut: order[::-1][:k]."
assert _got == [1, 3], f"The two best scores are 0.9 at position 1 and 0.5 at position 3, so the answer is [1, 3]. You returned {_got}."
assert np.asarray(top_k(_s, 4)).tolist() == [1, 3, 0, 2], "With k = 4 you should get every position, best first: [1, 3, 0, 2]."
</script>
<div data-hint>A slice with a step of -1 walks backwards: <code>order[::-1]</code>.</div>
</py-cell>

**`np.where(test, a, b)` chooses cell by cell**: where the test is true take from `a`, otherwise from `b`. With only a test, it returns the positions where the test is true. **Two lists in the brackets pick one cell per pair**, which is how training code reads off the probability each row gave to its correct answer. `np.log` then turns a probability into a penalty that is 0 for a sure, correct answer and large for a confident miss.

<py-cell id="d5-where" title="where, paired lists and log" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

x = np.array([-2.0, 0.5, 3.0])
print(np.where(x > 0, x, 0.0))       # negative cells replaced by 0
print(np.where(x > 0)[0])            # the positions where the test is true

P = np.array([[0.25, 0.25, 0.5],     # probabilities for 2 rows
              [0.125, 0.375, 0.5]])
right = [2, 0]                       # the correct column for row 0 and for row 1
picked = P[[0, 1], right]            # P[0, 2] and P[1, 0]
print(picked)
print(np.round(-np.log(picked), 3))  # small when the right answer got a high probability
</script>
</py-cell>

### A forward pass in four lines

Put the lesson together: ids go in, a next-token choice comes out. This is the skeleton of the picoGPT lines above, with one table where a real model has many.

<py-cell id="d6-forward" title="Exercise · ids in, next token out" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

E = np.array([[1.0, 0.0, 0.0],        # embedding table: 4 token ids, 3 numbers each   (4, 3)
              [0.0, 1.0, 0.0],
              [0.0, 0.0, 1.0],
              [1.0, 1.0, 0.0]])
W = np.array([[0.0, 2.0, 0.0, 0.0],   # turns 3 numbers into a score for each of 4 tokens   (3, 4)
              [0.0, 0.0, 3.0, 0.0],
              [1.0, 0.0, 0.0, 0.0]])

def forward(ids):
    X = ____                                             # (len(ids), 3)   one row of E per id
    logits = ____                                        # (len(ids), 4)   scores for every token
    exps = np.exp(logits - logits.max(axis=-1, keepdims=True))
    probs = exps / exps.sum(axis=-1, keepdims=True)      # (len(ids), 4)   each row adds up to 1
    return probs, probs.argmax(axis=____)                # (len(ids),)     best token for each row

probs, next_ids = forward([3, 0])
print(np.round(probs, 3))
print(next_ids)
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

E = np.array([[1.0, 0.0, 0.0],        # embedding table: 4 token ids, 3 numbers each   (4, 3)
              [0.0, 1.0, 0.0],
              [0.0, 0.0, 1.0],
              [1.0, 1.0, 0.0]])
W = np.array([[0.0, 2.0, 0.0, 0.0],   # turns 3 numbers into a score for each of 4 tokens   (3, 4)
              [0.0, 0.0, 3.0, 0.0],
              [1.0, 0.0, 0.0, 0.0]])

def forward(ids):
    X = E[ids]                                           # (len(ids), 3)   one row of E per id
    logits = X @ W                                       # (len(ids), 4)   scores for every token
    exps = np.exp(logits - logits.max(axis=-1, keepdims=True))
    probs = exps / exps.sum(axis=-1, keepdims=True)      # (len(ids), 4)   each row adds up to 1
    return probs, probs.argmax(axis=-1)                  # (len(ids),)     best token for each row

probs, next_ids = forward([3, 0])
print(np.round(probs, 3))
print(next_ids)
</script>
<script type="text/x-python" data-part="check">
try:
    _p, _n = forward([3, 0, 2])
except ValueError as _e:
    raise AssertionError(f"NumPy stopped with: {_e}\nCheck the shapes. X should be (3, 3) for three ids: E[ids]. logits should be (3, 4): X @ W, and not X * W or W @ X.") from None
_p, _n = np.asarray(_p), np.asarray(_n)
assert _p.shape == (3, 4), f"probs should have shape (3, 4) for three ids: one row per id, one probability per token. Yours is {_p.shape}."
assert _n.shape == (3,), f"next_ids should have shape (3,): one choice per row. Yours is {_n.shape}. axis=0 gives one choice per COLUMN, shape (4,). Collapse the last axis: axis=-1 (or axis=1)."
assert _n.tolist() == [2, 1, 0], f"For ids [3, 0, 2] the logits are [[0, 2, 3, 0], [0, 2, 0, 0], [1, 0, 0, 0]], so the best tokens are [2, 1, 0]. You returned {_n.tolist()}."
assert np.allclose(_p.sum(axis=-1), 1.0), "Each row of probs should add up to 1."
assert np.isclose(_p[1, 1], np.exp(2.0) / (np.exp(2.0) + 3.0)), f"Row 1 has logits [0, 2, 0, 0], so its probability for token 1 should be about 0.711. Yours is {float(_p[1, 1]):.3f}."
</script>
<div data-hint>A list of ids in the brackets picks rows of <code>E</code>, as in "Picking cells, rows and columns" above.</div>
<div data-hint><code>(len(ids), 3) @ (3, 4)</code> gives <code>(len(ids), 4)</code>. Which of <code>X</code> and <code>W</code> goes first? An error that says <code>could not be broadcast together with shapes (2,3) (3,4)</code> means you wrote <code>*</code>. One that starts with <code>matmul</code> and ends <code>(size 2 is different from 4)</code> means the two are the wrong way round: <code>W @ X</code> puts 4 against 2.</div>
<div data-hint>One choice per row means the last axis has to disappear.</div>
</py-cell>

For ids `[3, 0]`, the rows of `E` are `[1, 1, 0]` and `[1, 0, 0]`. Against `W` they give the logits `[0, 2, 3, 0]` and `[0, 2, 0, 0]`, so the choices are tokens 2 and 1.

### einsum, at reading level

You will meet `np.einsum` and `torch.einsum` in model code. You do not need to write it yet, only to read it. The string names the axes of each input with letters, then the axes of the output after `->`.

Two rules decode almost every case:

- A letter that appears in **two inputs** means "these sizes must match, and the cells are multiplied".
- A letter that is **missing after the arrow** means "this axis is summed away".

| einsum | Read as | Same as |
|---|---|---|
| `"nk,km->nm"` | `k` is shared and missing from the output: multiply and add over `k` | `A @ B` |
| `"nk->n"` | `k` is missing: sum over it | `A.sum(axis=1)` |
| `"ik,jk->ij"` | every row `i` of the first against every row `j` of the second, added over `k` | `A @ B.T` |
| `"bnk,bkm->bnm"` | `b` appears everywhere: carried along | `A @ B` on three axes |

Notice that the string is a shape comment that runs. That is why people use it.

One warning for when you read the manual. Its sentence "Whenever a label is repeated it is summed" describes strings without `->`. With an arrow, as in every string here, the arrow decides: `b` in the last row is repeated and kept.

<py-cell id="d7-einsum" title="Exercise · say it without einsum" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

A = np.arange(6.0).reshape(2, 3)      # (2, 3)
B = np.arange(12.0).reshape(3, 4)     # (3, 4)

r1 = ____        # the same as np.einsum("nk,km->nm", A, B)
r2 = ____        # the same as np.einsum("nk->n", A)
r3 = ____        # the same as np.einsum("ik,jk->ij", A, A)

print(r1.shape, r2.shape, r3.shape)
print(r3)
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

A = np.arange(6.0).reshape(2, 3)      # (2, 3)
B = np.arange(12.0).reshape(3, 4)     # (3, 4)

r1 = A @ B                # the same as np.einsum("nk,km->nm", A, B)
r2 = A.sum(axis=1)        # the same as np.einsum("nk->n", A)
r3 = A @ A.T              # the same as np.einsum("ik,jk->ij", A, A)

print(r1.shape, r2.shape, r3.shape)
print(r3)
</script>
<script type="text/x-python" data-part="check">
_A = np.arange(6.0).reshape(2, 3)
_B = np.arange(12.0).reshape(3, 4)
assert np.shape(r1) == (2, 4), f'"nk,km->nm" leaves n and m: shape (2, 4). Your r1 has shape {np.shape(r1)}. k is shared and summed away, which is what @ does: A @ B.'
assert np.allclose(r1, np.einsum("nk,km->nm", _A, _B)), "r1 has the right shape and the wrong numbers. A * something is elementwise; this one is A @ B."
assert np.shape(r2) == (2,), f'"nk->n" keeps n and sums k away: shape (2,). Your r2 has shape {np.shape(r2)}. Shape (3,) means you summed over axis 0. k is the second axis: A.sum(axis=1).'
assert np.allclose(r2, [3.0, 12.0]), f"r2 should be the row totals [3, 12]. You got {np.asarray(r2).tolist()}."
assert np.shape(r3) == (2, 2), f'"ik,jk->ij" gives one number for every pair of rows: shape (2, 2). Your r3 has shape {np.shape(r3)}. A @ A is an error here; the second A needs its axes swapped: A @ A.T. (A.T @ A has shape (3, 3).)'
assert np.allclose(r3, [[5.0, 14.0], [14.0, 50.0]]), f"r3 should be [[5, 14], [14, 50]]: each row of A against each row of A. You got {np.asarray(r3).tolist()}."
</script>
<div data-hint>The first is the shape rule from the lesson, letter for letter.</div>
<div data-hint>For the third: <code>(2, 3) @ (3, 2)</code> gives <code>(2, 2)</code>. What turns <code>A</code> into shape <code>(3, 2)</code>?</div>
<div data-hint>Did NumPy stop with a message that starts with <code>matmul</code> and ends <code>(size 2 is different from 3)</code>? Then <code>r3</code> is <code>A @ A</code>, which is <code>(2, 3) @ (2, 3)</code>: the inner sizes are 3 and 2. Swap the axes of the second one: <code>A @ A.T</code>.</div>
</py-cell>

The third pattern, `A @ B.T`, scores every row of one table against every row of another. It is step 2 with many queries at once, and it is the `q @ k.T` in the attention line.

### When vectorising stops helping

Array operations are not always the right tool.

**Tiny arrays.** Every NumPy call has a fixed cost: checking types, working out the result shape, allocating the result. For three numbers that cost is larger than the work.

<py-cell id="d8-tiny" title="Small arrays: list against array" packages="numpy">
<script type="text/x-python" data-part="starter">
import time
import numpy as np

def microseconds(fn, times=20_000):
    start = time.perf_counter()
    for _ in range(times):
        fn()
    return max(time.perf_counter() - start, 1e-9) * 1_000_000 / times

for n in [3, 30, 300, 3000]:
    as_list = [float(i) for i in range(n)]
    as_array = np.array(as_list)
    times = 20_000 if n <= 30 else 2_000
    t_list = microseconds(lambda: [2 * v + 1 for v in as_list], times)
    t_array = microseconds(lambda: 2 * as_array + 1, times)
    print(f"{n:5} numbers   list {t_list:8.2f}   numpy {t_array:8.2f}   microseconds")
</script>
</py-cell>

In our runs the plain list won at 3 numbers and lost clearly at 3,000. Read your own output for where the two cross on your machine.

**Steps that depend on the step before.** Generating text one token at a time, the merge loop in a tokenizer, the character loop in `min-char-rnn.py`: each pass needs the result of the last one. You vectorise the work inside each step and keep the loop.

**Temporaries.** `a * b + c * d` builds three full arrays before the answer exists. With arrays of a gigabyte each, that matters. In-place forms such as `a *= b` and the `out=` argument avoid it, at the price of the aliasing risks from Break it.

**Readability.** A clever one-liner with three `None`s in it is worse than a two-line loop over ten items. Vectorise the hot path, where the data is large.

### From NumPy to PyTorch

Module 1 repeats this lesson in PyTorch ([PyTorch 1: tensors and shapes](#/l/1-neural-networks/pytorch-tensors-and-shapes)). The ideas carry over unchanged, and a handful of names differ. Every row below is from the PyTorch 2.16 documentation or from nanoGPT.

| NumPy | PyTorch | Note |
|---|---|---|
| `np.array(x)` | `torch.tensor(x)` | also takes `device=` (for example a GPU) and `requires_grad=` |
| `a.shape`, `a.shape[-1]` | `t.size()`, `t.size(-1)` | nanoGPT writes `B, T, C = x.size()` |
| `axis=` | `dim=` | `torch.sum(input, dim, keepdim=False)` |
| `keepdims=` | `keepdim=` | no final `s` |
| `a.reshape(...)` | `t.reshape(...)`, `t.view(...)` | `view` never copies, and fails when it would have to |
| `a[:, None]` | `torch.unsqueeze(t, 1)` | "a dimension of size one inserted at the specified position" |
| `a.T`, for a table | `t.transpose(-2, -1)` | with more axes NumPy's `.T` reverses all of them, and `transpose(-2, -1)` swaps only the last two |
| `a @ b` | `a @ b` | same rule, same broadcasting of the axes in front |
| `float64` by default | `float32` by default | "its default floating point dtype is torch.float32" |
| a view shares memory | `torch.from_numpy(a)` shares memory with `a` | "Modifications to the tensor will be reflected in the ndarray and vice versa." |

Broadcasting is the same rule in both: "the dimension sizes must either be equal, one of them is 1, or one of them does not exist".

### Where NumPy sits

NumPy is not specific to AI. The paper that describes it, published in *Nature* in 2020, calls it "the primary array programming library for the Python language" and notes that it "was an important part of the software stack used in the discovery of gravitational waves and the first imaging of a black hole" ([Harris et al., 2020](https://arxiv.org/abs/2006.10256)). The same paper explains why the newer libraries look alike: several projects "have developed their own NumPy-like interfaces and array objects". Learning shapes, axes and broadcasting once pays off in all of them.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Rows do not add up to 1 after normalising, no error | A total taken without `keepdims=True` on a square table | `assert np.allclose(p.sum(axis=-1), 1.0)`, and test on a non-square table |
| `operands could not be broadcast together with shapes (4,3) (4,)` | A per-row array of shape `(n,)` used against `(n, k)` | Make it `(n, 1)`: `keepdims=True` or `[:, None]` |
| `matmul: Input operand 1 has a mismatch in its core dimension 0` | Inner sizes of `@` differ, often a missing `.T` | Print both shapes and read them as `(n, k) @ (k, m)` |
| Result has shape `(n, n)` where `(n,)` was expected | A `(n,)` array met a `(n, 1)` array in elementwise arithmetic | Print both shapes; flatten one with `.reshape(-1)` or add an axis to the other |
| A dataset changes when a batch is edited | The batch is a slice, which is a view | `np.shares_memory(batch, data)`; use `.copy()` |
| Right shape, wrong numbers after "reshaping" | `reshape` used where `.T` was needed, or the reverse | Try it on `np.arange(6).reshape(2, 3)` and look |
| `nan` in a softmax | `exp` overflowed on a large score | Subtract the row maximum first |
| Memory doubles for no clear reason | A `float64` array mixed into `float32` work | Print `.dtype` after each line |
| An out-of-memory crash on one short line | Broadcasting built a huge result, such as `(n, 1, k)` against `(1, m, k)` | Write the result shape and multiply it out |
| The array version is slower than the loop | The arrays are tiny, or the loop converts lists to arrays on every pass | Time it; convert once, outside the loop |
| `[np.float64(0.5), ...]` in printed output | A list of NumPy numbers shows each one's type | Print an array, or call `.tolist()` |

### Harder exercises

1. Write `normalise_rows(D)` that divides every row by its length, so that `normalise_rows(D) @ q_unit` gives cosine similarity directly. Check it against `cosine_np` on a `(5, 3)` table. Then explain why search systems store rows already normalised.
2. Score 4 queries against 1,000 documents at once: `Q` is `(4, 64)`, `D` is `(1000, 64)`. Produce a `(4, 1000)` table of cosine similarities in one expression, and the best document for each query with one `argmax`. Write the shape after every step.
3. `scores` has shape `(8, 50)`. For each row, set every score that is not among that row's 5 largest to `-np.inf`, then apply the stable softmax. This is top-k sampling, from the lesson on [sampling](#/l/0-start/sampling). Hint: `np.sort(scores, axis=-1)[:, -5]` is each row's fifth largest score, with shape `(8,)`. What shape must it have before you compare it with `scores`?
4. Subtract each column's mean from a `(100, 3)` table, then each row's mean from a `(3, 100)` table. One needs `keepdims=True` and one does not. Predict which before you run it, and explain it with the "1s go on the left" rule.
5. Time `A[:, None, :] - B[None, :, :]` followed by squaring and summing over the last axis against the identity `(a - b)² = a² - 2ab + b²` written with `@`, for 2,000 rows of 64 numbers. Compare the time and the peak memory of the two.
6. Rewrite `cosine_loop` so that it still loops over rows, and uses `row @ q` inside. Time it against the pure loop and the pure array version. What does the middle result tell you about where the time goes?

### Interview questions

**What is broadcasting, and what is its rule?**
It is how NumPy combines arrays of different shapes in elementwise operations without copying. Line the shapes up on the right. Each pair of sizes must be equal, or one of them must be 1, and a missing size counts as 1. Sizes of 1 are stretched. The result takes the larger size at each position.

**`x` has shape `(32, 10)`. Normalise each row to sum to 1.**
`x / x.sum(axis=1, keepdims=True)`. Without `keepdims` the totals have shape `(32,)`, which lines up with the last axis, 10, and raises an error. On a square array it would not raise, and would divide each column by a row's total.

**What does `axis=0` mean in `x.sum(axis=0)`?**
The first axis is summed over and removed from the shape. For a table that is "down the rows", giving one total per column.

**What is the difference between `*` and `@`?**
`*` multiplies matching cells and follows broadcasting. `@` is matrix multiplication: for `(n, k) @ (k, m)` each output cell is a row times a column, multiplied pairwise and added, and the result is `(n, m)`.

**When does NumPy return a view, and why does it matter?**
Slices, `.T` and most reshapes return views that share memory with the original. Indexing with a list or a boolean test, arithmetic and `.copy()` return new arrays. It matters because writing to a view changes the original, and because views make slicing large arrays free.

**Why is the NumPy version of a loop faster?**
The loop runs in compiled code over one block of same-typed numbers, instead of Python handling each number as a separate object and looking up each operation. For matrix multiplication it also calls tuned BLAS routines. The gain disappears for very small arrays, where the fixed cost of a call dominates.

**How much memory does a `(50000, 768)` `float32` array take?**
38.4 million cells at 4 bytes each: 153.6 MB. The same array in `float64` is 307.2 MB.

**How would you debug a model whose output has the right shape but wrong values?**
Shrink to a case small enough to do by hand, with a different size on every axis. Print shapes after every line and compare with the shape you expect. Check `keepdims`, the axis of every reduction, `reshape` against transpose, and whether any array is a view of another.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="(4,) and (4, 1)">

`x` has shape `(4, 3)`. What are the shapes of `x.sum(axis=1)` and `x.sum(axis=1, keepdims=True)`, and which one can you divide `x` by?

<div slot="answer">

`(4,)` and `(4, 1)`. The axis you name disappears, or stays as size 1 with `keepdims=True`. Only `(4, 1)` can divide `x`: lined up on the right, 1 fits 3 and 4 fits 4. With `(4,)`, 4 sits under 3 and NumPy raises an error.

</div>
</recall-q>
<recall-q id="r2" answer="(5, 2)">

State the shape rule for `@`, and use it on `(5, 8) @ (8, 2)`. How is `@` different from `*`?

<div slot="answer">

`(n, k) @ (k, m)` gives `(n, m)`: the inner sizes must match, and they vanish. So the result is `(5, 2)`. `*` multiplies matching cells and keeps the grid. `@` multiplies a row by a column pair by pair and adds the results.

</div>
</recall-q>
<recall-q id="r3">

`batch = data[0:2]` and then `batch -= 1`. What happens to `data`, why, and name two ways to avoid it.

<div slot="answer">

The first two rows of `data` are reduced by 1 too. A slice is a view: it shares memory with the original. Avoid it with `data[0:2].copy()`, or by writing `batch = batch - 1`, which builds a new array instead of writing into the old memory. Picking rows with a list, `data[[0, 1]]`, also copies.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="numpy-absolute-beginners,numpy-quickstart,numpy-broadcasting-guide,numpy-copies-and-views,cs231n-numpy-tutorial,alammar-visual-numpy,mody-gpt-60-lines-numpy,karpathy-makemore-1-video,rougier-from-python-to-numpy,harris-array-programming-numpy"></res-list>
