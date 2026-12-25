# Claims sheet: "Just enough NumPy" (`0-start/just-enough-numpy`)

Compiled 25 December 2026. Every source below was opened on that date. "Page date" is the date the page or commit itself shows; "undated" means the page shows none.

**How the checks were done.** Documentation was read from the NumPy repository at the tag `v2.4.6` (the `.rst` sources of the manual and release notes, and the C sources for error messages), fetched with `curl`. Web pages were fetched with `curl` and read as text. Code quotations come from the raw files at the pinned commits. Nothing was installed. Everything marked **Run** was executed in the site's own Python (Pyodide 314.0.8, Python 3.14.2, NumPy 2.4.6) through the page at the local static server, and the output shown is what it printed.

**Labels.** *Documented*: the source states it. *Run*: observed by running it in the site's Pyodide. *General*: a standard definition, not tied to one source.

---

## 1. Versions (the Right now box)

| Claim | Evidence | URL | Date |
|---|---|---|---|
| The site's Pyodide is 314.0.8 with Python 3.14.2 and NumPy 2.4.6 | lock file: `"python": "3.14.2"`, numpy `"version": "2.4.6"`, file `numpy-2.4.6-cp314-cp314-pyemscripten_2026_0_wasm32.whl`; **Run**: `np.__version__` prints `2.4.6`, Python `3.14.2` | https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json | Pyodide 314.0.8 released 2026-11-13 (from `research/tech-and-viewinter.md`) |
| NumPy 2.4.6 was released 18 May 2026 | PyPI JSON: 2.4.6 upload time `2026-05-18T23:33:13` | https://pypi.org/project/numpy/ (JSON API `https://pypi.org/pypi/numpy/json`) | 2026-05-18 |
| Newest NumPy is 2.5.5 (15 Nov 2026); 2.6.0rc1 on 8 Dec 2026 | PyPI JSON: `info.version` = `2.5.5`, upload `2026-11-15T21:30:10`; `2.6.0rc1` upload `2026-12-08T10:05:07` | same | 2026-11-15, 2026-12-08 |
| Other release dates used for context: 2.0.0 on 2024-06-16, 2.4.0 on 2025-12-20, 2.5.0 on 2026-06-21 | PyPI JSON upload times; numpy.org/news: "NumPy 2.5.0 released, 21 Jun, 2026", "NumPy 2.4.0 released, 20 Dec, 2025" | https://numpy.org/news/ | as shown |
| PyTorch stable docs are for 2.16; 2.16.0 published 17 Dec 2026 | `docs.pytorch.org/docs/stable/...` redirects to `/docs/2.16/...`; PyPI JSON for `torch`: version `2.16.0`, upload `2026-12-17T15:29:08` | https://docs.pytorch.org/docs/2.16/notes/broadcasting.html | 2026-12-17 |

## 2. What changed in NumPy 2.x that a beginner sees

- **Scalar repr.** *Documented.* 2.0.0 notes, "Representation of NumPy scalars changed": "As per NEP 51, the scalar representation has been updated to include the type information to avoid confusion with Python scalars. Scalars are now printed as `np.float64(3.0)` rather than just `3.0`." NEP 51: "The NEP does not propose to change how these scalars print – only their representation (`__repr__`) will be changed." URLs: https://numpy.org/doc/2.4/release/2.0.0-notes.html , https://numpy.org/neps/nep-0051-scalar-representation.html. **Run:** `print(a.sum())` → `6`; `repr(a.sum())` → `np.int32(6)`; `print([a.sum()])` → `[np.int32(6)]`; `repr(f.mean())` → `np.float64(2.625)`.
- **Python numbers do not change the dtype (NEP 50).** *Documented.* 2.0.0 notes: "Improvements to type promotion behavior was changed by adopting NEP 50. This fixes many user surprises about promotions which previously often depended on data values of input arrays rather than only their dtypes." NEP 50 abstract: "Python scalars will be considered 'weakly' typed. When a NumPy array/scalar is combined with a Python scalar, it will be converted to the NumPy dtype, such that: `np.array([1, 2, 3], dtype=np.uint8) + 1  # returns a uint8 array`". URL: https://numpy.org/neps/nep-0050-scalar-promotion.html. **Run:** `(np.ones(3, dtype=np.float32) * 2.0).dtype` → `float32`; `(float32 array + float64 array).dtype` → `float64`.
- **Default integer.** *Documented:* 2.0.0 notes, "Default integer dtype is now 64-bit on 64-bit Windows": "The default NumPy integer is now 64-bit on all 64-bit systems". **Run:** in the site's Pyodide `np.array([1, 2, 3]).dtype`, `np.arange(6).dtype` and `a.argmax().dtype` all print `int32`, and `np.intp` is `numpy.int32` (the build is `wasm32`, per the lock file's `"arch": "wasm32"`). The lesson therefore never prints or asserts an integer dtype. CI is 64-bit Linux, where the same lines give `int64`.
- **`reshape(newshape=...)` removed.** *Documented.* 2.4.0 notes: "The `newshape` parameter was deprecated in NumPy 2.1.0 and has been removed from `numpy.reshape`. Pass it positionally or use `shape=` on newer NumPy versions." URL: https://numpy.org/doc/2.4/release/2.4.0-notes.html
- **`descending=True` for sort and argsort is 2.5 only.** *Documented.* 2.5.0 notes: "Users can now pass the `descending=True` keyword argument to `numpy.sort` and `numpy.argsort` to sort and argsort arrays in descending order." URL: https://numpy.org/doc/2.5/release/2.5.0-notes.html. **Run** on 2.4.6: `np.argsort(x, descending=True)` raises `TypeError: argsort() got an unexpected keyword argument 'descending'`.
- Not used in the lesson, noted for reviewers: 2.2.0 notes say the repr of summarised arrays now includes the shape; 2.3.0 notes changed float16/float32 printing thresholds; 2.4.0 says setting `ndarray.shape` in place is pending deprecation.

## 3. The array model

| Claim in the lesson | Quote | Source |
|---|---|---|
| An array is a grid of numbers, all of the same type, with a shape | "NumPy's main object is the homogeneous multidimensional array. It is a table of elements (usually numbers), all of the same type, indexed by a tuple of non-negative integers. In NumPy dimensions are called *axes*." | quickstart, https://numpy.org/doc/2.4/user/quickstart.html |
| The same, in CS231n's words | "A numpy array is a grid of values, all of the same type, and is indexed by a tuple of nonnegative integers." | https://cs231n.github.io/python-numpy-tutorial/ (undated) |
| Shape | "The shape of an array is a tuple of non-negative integers that specify the number of elements along each dimension." | absolute beginners guide, https://numpy.org/doc/2.4/user/absolute_beginners.html |
| vector / matrix / tensor are names for 1, 2, N axes; PyTorch's structure is the tensor | "You might hear of a 0-D (zero-dimensional) array referred to as a 'scalar', a 1-D (one-dimensional) array as a 'vector', a 2-D (two-dimensional) array as a 'matrix', or an N-D ... array as a 'tensor'. ... (e.g. the fundamental data structure of PyTorch is the 'tensor')." | same |
| `*` is elementwise, `@` is the matrix product | "Unlike in many matrix languages, the product operator `*` operates elementwise in NumPy arrays. The matrix product can be performed using the `@` operator (in python >=3.5) or the `dot` function or method" | quickstart |
| Seeded random generator | quickstart uses `rg = np.random.default_rng(1)  # create instance of default random number generator`. **Run:** `np.random.default_rng(0).random(3)` → `[0.63696169 0.26978671 0.04097352]` (the same numbers the beginners' guide prints) | quickstart |
| Why arrays are fast (restrictions) | "All elements of the array must be of the same type of data. ... When these conditions are met, NumPy exploits these characteristics to make the array faster, more memory efficient, and more convenient to use than less restrictive data structures." | absolute beginners guide |

## 4. Broadcasting

- **The rule.** *Documented.* "When operating on two arrays, NumPy compares their shapes element-wise. It starts with the trailing (i.e. rightmost) dimension and works its way left. Two dimensions are compatible when 1) they are equal, or 2) one of them is 1." and "Note that missing dimensions are assumed to have size one." and "dimensions with size 1 are stretched or 'copied' to match the other." URL: https://numpy.org/doc/2.4/user/basics.broadcasting.html
- **Four-axis example** quoted in Go deeper, verbatim from the same page: `A (4d array): 8 x 1 x 6 x 1`, `B (3d array): 7 x 1 x 5`, `Result (4d array): 8 x 7 x 6 x 5`. **Run:** `(np.ones((8,1,6,1)) + np.ones((7,1,5))).shape` → `(8, 7, 6, 5)`.
- **Stretching copies nothing.** "The stretching analogy is only conceptual. NumPy is smart enough to use the original scalar value without actually making copies".
- **Broadcasting can waste memory.** "There are, however, cases where broadcasting is a bad idea because it leads to inefficient use of memory that slows computation." The lesson's 307,200 MB example is arithmetic: 10,000 × 10,000 × 768 = 76,800,000,000 cells × 4 bytes = 307,200,000,000 bytes. `(10000, 10000)` float32 = 100,000,000 × 4 = 400,000,000 bytes = 400 MB.
- **Error text.** *Documented in source and Run.* `numpy/_core/src/multiarray/nditer_constr.c` (v2.4.6): `"operands could not be broadcast together with shapes %S"`; shapes are formatted by `convert_shape_to_string` in `common.c` with no space after the comma and a trailing space. **Run:** `np.ones((4, 3)) + np.ones(4)` → `operands could not be broadcast together with shapes (4,3) (4,) `; `np.ones((2,3)) * np.ones((3,2))` → `... shapes (2,3) (3,2) `; `np.ones((2,3)) + np.ones(2)` → `... shapes (2,3) (2,) `.
- **Run:** `(np.ones((3,1)) + np.ones(4)).shape` → `(3, 4)`.

## 5. `@`

- **Rule and behaviour with 1-D and N-D.** *Documented*, `numpy.matmul` docstring (v2.4.6): "If both arguments are 2-D they are multiplied like conventional matrices. If either argument is N-D, N > 2, it is treated as a stack of matrices residing in the last two indexes and broadcast accordingly. If the first argument is 1-D, it is promoted to a matrix by prepending a 1 to its dimensions. After matrix multiplication the prepended 1 is removed. ... If the second argument is 1-D, it is promoted to a matrix by appending a 1 to its dimensions." Signature in the same docstring: `(n,k),(k,m)->(n,m)`. URL: https://numpy.org/doc/2.4/reference/generated/numpy.matmul.html
- **`dot` differs; scalars not allowed; BLAS.** Same docstring: "`matmul` differs from `dot` in two important ways: Multiplication by scalars is not allowed, use `*` instead. Stacks of matrices are broadcast together as if the matrices were elements" and "It uses an optimized BLAS library when possible".
- **Error text.** Source `numpy/_core/src/umath/ufunc_object.c`: `"%s: %s operand %d has a mismatch in its core dimension %d, with gufunc signature %s (size %zd is different from %zd)"`; matmul's signature in `generate_umath.py` is `'(n?,k),(k,m?)->(n?,m?)'`. **Run:** `np.ones((2,3)) @ np.ones((2,3))` → `matmul: Input operand 1 has a mismatch in its core dimension 0, with gufunc signature (n?,k),(k,m?)->(n?,m?) (size 2 is different from 3)`. `np.float64(2) @ np.ones(3)` → `matmul: Input operand 0 does not have enough dimensions (has 0, gufunc core with signature (n?,k),(k,m?)->(n?,m?) requires 1)`.
- **Run, shapes:** `(3,)@(3,)` → `()`; `(2,3)@(3,)` → `(2,)`; `(3,)@(3,4)` → `(4,)`; `(2,3,4)@(2,4,5)` → `(2, 3, 5)`; `(5,2,3)@(3,4)` → `(5, 2, 4)`.
- The reading of "`?` marks a size that may be missing" follows from the docstring's 1-D rules and the signature; it is an *interpretation* of the signature, consistent with the runs above.

## 6. Views and copies

- "Views are created when elements can be addressed with offsets and strides in the original array. Hence, basic indexing always creates views." and "Advanced indexing, on the other hand, always creates copies." Source: https://numpy.org/doc/2.4/user/basics.copies.html. Indexing guide: "Advanced indexing always returns a *copy* of the data (contrast with basic slicing that returns a view)." https://numpy.org/doc/2.4/user/basics.indexing.html
- "The `numpy.reshape` function creates a view where possible or a copy otherwise. ... in some cases where the array becomes non-contiguous (perhaps after a `ndarray.transpose` operation), the reshaping cannot be done by modifying strides and requires a copy." (copies page)
- **Run** (cell `d0-strides`): strides `(32, 8)`, `(8, 32)`, `(32, 16)`; `shares_memory(a, t)` and `(a, t.T)` → `True True`; `(a, t[[0, 2]])` → `False`; `(a, t.T.reshape(-1))` → `False`.
- **Run** (cell `b2-cell`): after `batch = data[0:2]; batch -= 1.0`, `data` prints `[[0. 1.] [2. 3.] [5. 6.]]`.
- "a Python list slice copies" is *General* Python behaviour (also stated in the `python-slicing` catch-up card: "`a[start:stop]` copies out part of a list").

## 7. einsum

- "The subscripts string is a comma-separated list of subscript labels, where each label refers to a dimension of the corresponding operand. Whenever a label is repeated it is summed" and "`np.einsum('ij,jk', a, b)` describes traditional matrix multiplication and is equivalent to `np.matmul(a,b)`" and "In *explicit mode* the output can be directly controlled by specifying output subscript labels. This requires the identifier '->'". Source: `numpy.einsum` docstring, https://numpy.org/doc/2.4/reference/generated/numpy.einsum.html
- **Run:** `einsum("nk,km->nm", A, B)` equals `A @ B`; `einsum("nk->n", A)` equals `A.sum(axis=1)` = `[3.0, 12.0]`; `einsum("ik,jk->ij", A, A)` equals `A @ A.T` = `[[5.0, 14.0], [14.0, 50.0]]`, for `A = np.arange(6.0).reshape(2, 3)`.
- The lesson's two reading rules ("a letter in two inputs is multiplied; a letter missing after the arrow is summed") are a *simplification* for explicit mode. They are consistent with the docstring and the runs. The `"bnk,bkm->bnm"` row was not run.

## 8. Real code quoted

| Quote | File and line | Commit and date |
|---|---|---|
| `x = wte[inputs] + wpe[range(len(inputs))]  # [n_seq] -> [n_seq, n_embd]` | picoGPT `gpt2.py` L75; the line above it is the comment `# token + positional embeddings` | `dfb5df895a7a6b18705866a0bf7ec04947d8e05a`, 2023-02-17 |
| `return x @ w + b` (function `linear`, comment `# [m, in], [in, out], [out] -> [m, out]`) | L21 | same |
| `exp_x = np.exp(x - np.max(x, axis=-1, keepdims=True))` and `return exp_x / np.sum(exp_x, axis=-1, keepdims=True)` | L9, L10 | same |
| `return softmax(q @ k.T / np.sqrt(q.shape[-1]) + mask) @ v`, with the shape comment `# [n_q, d_k], [n_k, d_k], [n_k, d_v], [n_q, n_k] -> [n_q, d_v]` on L34 | L35 | same |
| `next_id = np.argmax(logits[-1])  # greedy sampling` | L91 | same |
| `return x @ wte.T  # [n_seq, n_embd] -> [n_seq, n_vocab]`; `transformer_block ... # [n_seq, n_embd] -> [n_seq, n_embd]` (supports "layers keep the shape; the last step gives one score per vocabulary entry") | L83, L63 | same |
| The file is 121 lines; `main` says "load encoder, hparams, and params from the released open-ai gpt-2 files" | whole file | same |
| `att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))` | nanoGPT `model.py` L67 | `f08abb45bd2285627d17da16daea14dda7e7253e`, 2023-06-14 |
| `att = F.softmax(att, dim=-1)` | L69 | same |
| `y = att @ v # (B, nh, T, T) x (B, nh, T, hs) -> (B, nh, T, hs)` | L71 | same |
| `B, T, C = x.size() # batch size, sequence length, embedding dimensionality (n_embd)` | L53 | same |
| `hs[t] = np.tanh(np.dot(Wxh, xs[t]) + np.dot(Whh, hs[t-1]) + bh) # hidden state` | Karpathy gist `min-char-rnn.py` L40; anchor `#file-min-char-rnn-py-L40` exists in the page | gist `d4dee566867f8291f086`; the page shows "Last active" 2026-12-17; the creation date was not read. The file uses `xrange`, so it is Python 2 code. Title: "Minimal character-level language model with a Vanilla Recurrent Neural Network, in Python/numpy" |

URLs: https://github.com/jaymody/picoGPT/blob/dfb5df895a7a6b18705866a0bf7ec04947d8e05a/gpt2.py , https://github.com/karpathy/nanoGPT/blob/f08abb45bd2285627d17da16daea14dda7e7253e/model.py , https://gist.github.com/karpathy/d4dee566867f8291f086

- **Mody's blog post.** Title "GPT in 60 Lines of NumPy", dated January 30, 2023. "In this post, we'll implement a GPT from scratch in just 60 lines of `numpy`." The page also says: "We'll then load the trained GPT-2 model weights released by OpenAI into our implementation and generate some text." and that `gpt2.py` "in its entirety is a mere 120 lines of code". https://jaykmody.com/blog/gpt-from-scratch/ (raw page read with `curl`).
- **Karpathy's makemore video.** Title "The spelled-out intro to language modeling: building makemore", published 2022-09-07, 7,065 seconds (1 h 57 min 45 s). Description, verbatim: "We use torch.tensor instead of numpy.array in this video. Their design (e.g. broadcasting, data types, etc.) is so similar that practicing one is basically practicing the other, just be careful with some of the APIs - how various functions are named, what arguments they take, etc. - these details can vary." Chapter list in the description includes "00:36:17 efficiency! vectorized normalization of the rows, tensor broadcasting" (36 × 60 + 17 = 2,177 s), "01:13:53 the "neural net": one linear layer of neurons implemented with matrix multiplication" and "01:18:46 transforming neural net outputs into probabilities: the softmax". The same description recommends the CS231n tutorial "for practice". https://www.youtube.com/watch?v=PaCmpygFfXo
  - The lesson says only that this chapter is "on exactly this operation" (normalising rows with broadcasting). It does **not** claim what Karpathy says in it; the video itself was not watched.
- "Logits" as the name of pre-softmax scores, and "weights" as the numbers a model learns, are *General* definitions. picoGPT uses the variable name `logits` for the model's output (L90).

## 9. PyTorch (the "NumPy to PyTorch" table), all from the 2.16 docs

- Broadcasting: "Many PyTorch operations support NumPy's broadcasting semantics." and "When iterating over the dimension sizes, starting at the trailing dimension, the dimension sizes must either be equal, one of them is 1, or one of them does not exist." https://docs.pytorch.org/docs/2.16/notes/broadcasting.html (page shows "Created On: May 08, 2026")
- `torch.sum(input, dim, keepdim=False, *, dtype=None)`: "If `keepdim` is `True`, the output tensor is of the same size as `input` except in the dimension(s) `dim` where it is of size 1." https://docs.pytorch.org/docs/2.16/generated/torch.sum.html
- `torch.tensor(data, *, dtype=None, device=None, requires_grad=False, pin_memory=False)`. https://docs.pytorch.org/docs/2.16/generated/torch.tensor.html
- `torch.unsqueeze(input, dim)`: "Returns a new tensor with a dimension of size one inserted at the specified position." 
- `Tensor.view(*shape)`: "The returned tensor shares the same data and must have the same number of elements ... Otherwise, it will not be possible to view `self` tensor as `shape` without copying it". `torch.reshape`: "When possible, the returned tensor will be a view of input. Otherwise, it will be a copy."
- `torch.matmul`: "If both tensors are 1-dimensional, the dot product (scalar) is returned. If both arguments are 2-dimensional, the matrix-matrix product is returned. ... The first N-2 dimensions of each argument, the batch dimensions, are broadcast".
- Default dtype: "When PyTorch is initialized its default floating point dtype is torch.float32". https://docs.pytorch.org/docs/2.16/generated/torch.set_default_dtype.html
- `torch.from_numpy`: "The returned tensor and `ndarray` share the same memory. Modifications to the tensor will be reflected in the `ndarray` and vice versa." https://docs.pytorch.org/docs/2.16/generated/torch.from_numpy.html

## 10. NumPy in science

- "NumPy is the primary array programming library for the Python language." / "in astronomy, NumPy was an important part of the software stack used in the discovery of gravitational waves and the first imaging of a black hole." / "several projects, targeting audiences with specialized needs, have developed their own NumPy-like interfaces and array objects." Abstract of Harris et al., "Array Programming with NumPy", arXiv:2006.10256, submitted 18 Jun 2020; journal reference shown on the arXiv page: Nature 585, 357 (2020). https://arxiv.org/abs/2006.10256. The Nature page itself (https://www.nature.com/articles/s41586-020-2649-2) returned HTTP 503 to an automated fetch, so the lesson links arXiv.

## 11. Numbers in the lesson, and where each comes from

All **Run** in the site's Pyodide unless marked arithmetic.

| Where | Value |
|---|---|
| `i1-make` | `(2, 3) 2 6`; `[[0. 0. 0.] [0. 0. 0.]]`; `[1. 1. 1. 1.]`; `[0 1 2 3 4]`; `[0.   0.25 0.5  0.75 1.  ]`; `(2, 3)`; `float64` |
| `s1-shape` | `(12,)`; the 3 × 4 table; `(3, 4) 2 12`; `(12,) (4, 3)`; `[0 4 8]` |
| `s2-index` | `2.1`; `[0. 1. 2. 3.]`; rows 3, 0, 3; rows 1 and 2; `[3.1 3.2]` |
| The idea, by hand | `[1,2,3] @ [4,5,6] = 32` (arithmetic); `D @ q = [3, 4, 25]` (**Run**: `[ 3.  4. 25.]`) |
| `s4-loop2` | `[0.6 0.8 1. ]`, `best row: 2` |
| `s5-loop3` | `[[0.665 0.245 0.09 ] [0.333 0.333 0.333]]`, `[1. 1.]`; unrounded row 0 is `0.66524096 0.24472847 0.09003057` |
| `b1-cell` | `[[0.25 0.125 0.25] [0.5 0.25 0.5] [0.25 0.375 0.5]]`; rows add up to `[0.625 1.25 1.125]`; row totals `[4, 8, 8]` (arithmetic) |
| `b3-cell` | `ValueError: operands could not be broadcast together with shapes (2,3) (3,2)`; `A * A = [[1, 4], [9, 16]]`, `A @ A = [[7, 10], [15, 22]]` |
| `d1-memory` | `153.6`, `307.2`, `307200.0` |
| `d2-float32` | `6 15`; `float64 24 bytes`; `float32 12 bytes`; `0.10000000149011612`; `float32`; `float64`; `True` |
| `d3-softmax` | naive: `[[nan nan nan] [0.09003057 0.24472847 0.66524096]]`; stable: `[[0.09 0.245 0.665] [0.09 0.245 0.665]]`. In Pyodide `np.exp(1000.0)` gave `inf` with **no** warning recorded even without `errstate`; native NumPy warns. |
| `d4-topk` | `[2 0 3 1]`; `[1 3] [0.9 0.5]` |
| `d5-where` | `[0.  0.5 3. ]`; `[1 2]`; `[0.5   0.125]`; `[0.693 2.079]` |
| `d6-forward` | `[[0.034 0.251 0.681 0.034] [0.096 0.711 0.096 0.096]]`; `[2 1]` |
| `d7-einsum` | `(2, 4) (2,) (2, 2)`; `[[ 5. 14.] [14. 50.]]` |
| Timings (vary) | Pyodide in the preview browser, three separate runs. Loop 1 (300,000 weights): 81×, 79×, and 55 to 133× in a size sweep. Loop 2 (2,000 × 64): 65×, 69×, 46 to 75×. Loop 3 (2,000 × 100): 20×, 24×, 25 to 40×. `d8-tiny`: 3 numbers: list 0.28 µs, NumPy 1.56 µs; 30: 2.09 against 1.61; 300: 24.7 against 1.95; 3,000: 217.3 against 4.15. The prose says "tens of times faster, and sometimes over a hundred" and "the plain list won at 3 numbers and lost clearly at 3,000". |
| Memory arithmetic | 50,000 × 768 = 38,400,000 cells; × 4 = 153,600,000 bytes = 153.6 MB; × 8 = 307.2 MB |

## Could not confirm

- **Native speed-ups.** No timing was taken outside the browser. The lesson says only that browser Python is slower than installed Python and that the numbers are not NumPy's best. It gives no native figure.
- **The `time.perf_counter` resolution in other browsers.** In the preview browser the clock moved in steps of 0.1 ms. Other browsers may be coarser. The cells average the NumPy call over 20 repeats and clamp the elapsed time above zero, so the ratio cannot divide by zero, but on a very coarse clock the printed ratio will be rough.
- **What the makemore chapter at 36:17 says.** Only its title and position were read from the video's own description.
- **Jay Alammar's post date** is not shown on the page; the resource entry says "opened 2026-12-25".
- **The creation date of `min-char-rnn.py`.** The lesson calls it "older" on the evidence of `xrange`, and gives no year.
- **"float32 keeps about 6 digits, float64 about 15"** is what `np.finfo(...).precision` printed in the run (`6 15`), not a quotation from the manual.
- **Why browser NumPy raised no overflow warning** was observed, not explained. The lesson does not mention the difference; it only says `np.errstate` silences the warning.
- **In the wild.** No company case study with a solid primary source fits this lesson, so there is no card.

---

# Appendix for later stages (copied from the Stage 1 report)

## Widget and flow spec

File: `widgets/just-enough-numpy.js` (front matter already says `widget: just-enough-numpy`). It defines one element, `<np-shapes>`, and registers two flows, `np-broadcast` and `np-axis`. Everything is computed in JS from the input.

### `<np-shapes id="np-play">` (in Play)

**Inputs**
- Two text inputs, "Shape A" and "Shape B", defaults `(3, 1)` and `(4,)`.
- Operation choice `+`, `*`, `@`, default `+`.
- A swap button.
- Accept `(3, 1)`, `3,1`, `3 1`, `(4,)`, `4`, `()`. Up to 6 axes, sizes 1 to 99.
- Bad text: plain message "Write a shape like (3, 1) or (4,)." and no result.
- `value` returns the normalised string, for example `(3, 1) + (4,)`. Fire a bubbling `input` event on every change, because the flow player reads `#np-play`.

**Output, live**
1. Verdict: "Works. Result shape (3, 4)" or "Fails", in an `aria-live` region.
2. Three rows of boxes (A, B, Result), right-aligned so each axis position is a column. A missing leading axis is a dashed box with a muted 1. Every stretched axis is highlighted with a label such as "1 → 4". On failure the first failing column from the right is in the bad colour.
3. Failure reason for `+` and `*`: "Axis sizes 3 and 4 do not fit: they are not equal and neither is 1." Under it, NumPy's message in mono, with NumPy's own shape format (no space after the comma): `ValueError: operands could not be broadcast together with shapes (4,3) (4,)`.
4. For `@`:
   - An arc joins the inner sizes (last of A, second-to-last of B, or B's only axis when B is 1-D).
   - If equal: struck through in the accent colour, and the result shows what is left.
   - If not equal: "Inner sizes 4 and 2 do not match." plus `ValueError: matmul: Input operand 1 has a mismatch in its core dimension 0, with gufunc signature (n?,k),(k,m?)->(n?,m?) (size 2 is different from 4)`. The pattern is "size <B's inner> is different from <A's inner>".
   - 1-D A `(k,)` acts as `(1, k)` and the 1 is dropped from the result. 1-D B acts as `(k, 1)`, likewise. Both 1-D gives "a single number".
   - Three or more axes: the last two follow the `@` rule and the leading axes follow broadcasting. If the leading axes fail, say "The axes in front, (2,) and (3,), do not broadcast." and quote no NumPy message.
   - `()` on either side: "`@` does not accept a single number. Use `*`." plus `matmul: Input operand 0 does not have enough dimensions (has 0, gufunc core with signature (n?,k),(k,m?)->(n?,m?) requires 1)` (operand 0 or 1).
5. Real arrays as grids, when A, B and the result have at most 2 axes and every size is at most 6.
   - For `+` and `*`: A holds 0, 10, 20, … in reading order and B holds 0, 1, 2, ….
   - For `@`: both hold 0, 1, 2, ….
   - Stretched copies are dimmed.
   - Clicking a result cell highlights its sources and shows the arithmetic, e.g. `10 + 2 = 12` or `0·0 + 1·4 + 2·8 = 20`.

**Expected results** (shapes confirmed in Pyodide, values by hand)

| Input | Result |
|---|---|
| `(3, 1) + (4,)` | `(3, 4)`; grid `[[0,1,2,3],[10,11,12,13],[20,21,22,23]]` |
| `(3, 1) * (4,)` | `[[0,0,0,0],[0,10,20,30],[0,20,40,60]]` |
| `(4, 3) + (4,)` | fails on the last axis, 3 and 4 |
| `(4, 3) + (4, 1)` | `(4, 3)` |
| `(4, 3) + (3,)` | `(4, 3)` |
| `(2, 3) * (3, 2)` | fails, message ends `shapes (2,3) (3,2)` |
| `(8, 1, 6, 1) + (7, 1, 5)` | `(8, 7, 6, 5)`, no grids |
| `(2, 3) @ (3, 4)` | `(2, 4)`; `[[20,23,26,29],[56,68,80,92]]` |
| `(3, 4) @ (2, 3)` | fails, "(size 2 is different from 4)" |
| `(2, 3) @ (2, 3)` | fails, "(size 2 is different from 3)" |
| `(3,) @ (3,)` | a single number, 5 |
| `(2, 3) @ (3,)` | `(2,)`, `[5, 14]` |
| `(3,) @ (3, 4)` | `(4,)`, `[20, 23, 26, 29]` |
| `(2, 3, 4) @ (2, 4, 5)` | `(2, 3, 5)` |
| `(5, 2, 3) @ (3, 4)` | `(5, 2, 4)` |
| `(2, 3, 4) @ (3, 4, 5)` | fails in the front axes |

Narrow layout (390 px): stack the inputs; grids scale or scroll.

### Flow `np-broadcast` (`input-from="#np-play"`, default `(3, 1) + (4,)`)

For `+` and `*`:
1. "Two shapes: (3, 1) and (4,)." Both drawn as boxes, as written.
2. "Line them up on the right." B slides right; a dashed 1 appears in its missing position. `why`: "A missing size counts as 1."
3. One step per axis, from the right. "Last axis: 1 and 4. One of them is 1, so it stretches to 4." Or, when equal, "3 and 3 are equal. Keep 3." The result box for that axis appears.
4. "Next axis: 3 and a missing 1. It stretches to 3."
5. Ask before drawing: `{q: 'What is the shape of the result?', kind: 'text', accept: '(3, 4)|(3,4)|3, 4|3,4|3 4', reveal: 'Take the larger size at each position: (3, 4).'}`. Then "Result: (3, 4)."
6. Only when grids are allowed (rule above): "The same with numbers." A as a 3×1 column (0, 10, 20), B as a row (0 1 2 3).
7. "A's one column is copied across 4 columns." Copies dimmed.
8. "B's one row is copied down 3 rows."
9. Ask: `{q: 'What goes in the bottom-right cell?', kind: 'number', accept: 23, reveal: '20 + 3 = 23.'}`. Then the result grid; cells are clickable with their sum.

On failure: steps 1 and 2, then per-axis steps up to the first failing axis: "Last axis: 3 and 4. Not equal, and neither is 1. NumPy stops here.", with NumPy's message as `why`. Put a choice ask before it: "Do 3 and 4 fit?", choices Yes / No, accept No.

For `@`:
1. The two shapes.
2. "Look at the inner sizes: the last of A and the first of B."
3. "3 and 3 match, so they vanish" (struck through), or the failure with NumPy's message.
4. Ask "What shape is left?", accept `(2, 4)` and its spellings.
5. Grids A (0..5) and B (0..11).
6. "Cell (0, 0): row 0 of A against column 0 of B: 0·0 + 1·4 + 2·8 = 20."
7. "Cell (0, 1): 0·1 + 1·5 + 2·9 = 23."
8. "All eight cells." `[[20,23,26,29],[56,68,80,92]]`.

Parse error: `throw new Error('Write two shapes and an operation, for example (3, 1) + (4,).')`.

### Flow `np-axis` (`input-from="#np-grid"`, a plain text input in the lesson, default `1 2 3; 4 5 6; 7 8 9; 10 11 12`)

Parsing: rows split on `;`, numbers on spaces or commas; 1 to 6 rows and columns; decimals and negatives allowed. Errors: "Every row needs the same number of numbers. Separate rows with ;" and "Use at most 6 rows and 6 columns."

`code` beside the flow:
```
x.sum(axis=0)
x.sum(axis=1)
t = x.sum(axis=1, keepdims=True)
x / t
```

Steps for the default (captions computed from the real row and column counts):
1. "A table of shape (4, 3): 4 rows, 3 columns."
2. Line 1. "sum(axis=0) goes down the rows." Column 0 slides down into one cell: `1 + 4 + 7 + 10 = 22`. `api.hand`: "axis=0: down".
3. Ask `{q: 'What is the total of the second column?', kind: 'number', accept: 26, reveal: '2 + 5 + 8 + 11 = 26.'}`, then column 1 collapses to 26.
4. Remaining columns collapse (30). "The 4 rows are gone: (4, 3) became (3,)." Result `[22, 26, 30]`.
5. Line 2, grid restored. Ask `{q: 'What shape does x.sum(axis=1) have?', choices: ['(4,)', '(3,)', '(4, 1)', '(1, 3)'], accept: '(4,)', reveal: 'The axis you name disappears: (4, 3) becomes (4,).'}`. Then each row slides right into one cell: 6, 15, 24, 33, drawn as a flat list labelled `(4,)`. `api.hand`: "axis=1: across".
6. Line 3. "keepdims=True keeps the axis, with size 1: shape (4, 1)." The totals stand as a column beside the grid.
7. Line 4. "(4, 3) / (4, 1): the column of totals is copied across 3 columns."
8. Line 4. "Every cell is divided by its own row's total. Each row now adds up to 1." Two decimals:
   - row 0: 0.17 0.33 0.50
   - row 1: 0.27 0.33 0.40
   - row 2: 0.29 0.33 0.38
   - row 3: 0.30 0.33 0.36
   - Clicking a cell shows e.g. `7 / 24 = 0.2917`. A row total of 0 shows "÷ 0" and the caption "A row that adds up to 0 cannot be divided."

Never put an ask's answer in the previous step's `data`.

## Numbers and outputs quoted in the prose

All were printed by Pyodide in the Stage 1 runs; re-check on the built page.

- **Predict**: `(4, 3).sum(axis=0)` gives 3 numbers.
- **The idea**: `[1,2,3] @ [4,5,6] = 32`; `D @ q = [3, 4, 25]`; `(5, 8) @ (8, 2)` → `(5, 2)`.
- **Step 1** (see the cell): last line `[0 4 8]`.
- **Step 2**: "row 2, column 1 holds 2.1"; id 3's row appears twice.
- **Step 4**: `[0.6 0.8 1. ]`, `best row: 2`; row lengths 1, 1, 5 and query length 5.
- **Step 5**: first row `[0.665, 0.245, 0.09]`; second row a third each; `[1. 1.]`.
- **Break it 1**: rows add up to 0.625, 1.25, 1.125; row totals `[4, 8, 8]`; column 0 divided by 4, columns 1 and 2 by 8.
- **Break it 2**: `data[0, 0]` becomes 0.
- **Break it 3**: `ValueError: operands could not be broadcast together with shapes (2,3) (3,2)`; fixed result shape `(2, 2)`; `A * A = [[1, 4], [9, 16]]`, `A @ A = [[7, 10], [15, 22]]`.
- **Timings** (they vary): "tens of times faster, sometimes over a hundred". Measured: loop 1 55 to 133×, loop 2 46 to 75×, loop 3 20 to 40×.
- **Go deeper**:
  - strides `(32, 8)`, `(8, 32)`, `(32, 16)`; the last line of `d0-strides` prints `False`
  - 38,400,000 cells; 153.6 MB; 307.2 MB; 76.8 billion cells = 307,200 MB; `(10000, 10000)` float32 = 400 MB
  - `6 15` digits; `0.10000000149011612`; `float32` then `float64`; `True` for 16,777,216 + 1
  - `(8,1,6,1) + (7,1,5)` → `(8,7,6,5)`
  - the full matmul error text for `(2, 3) @ (2, 3)`
  - naive softmax prints a row of `nan`
  - `d4-topk`: `[2 0 3 1]`, `[1 3]`
  - forward pass: logits `[0, 2, 3, 0]` and `[0, 2, 0, 0]`, choices 2 and 1, 0.711
  - einsum: `[3, 12]` and `[[5, 14], [14, 50]]`
  - `d8-tiny`: "the plain list won at 3 numbers and lost clearly at 3,000" (measured 0.28 vs 1.56 µs, and 217 vs 4.2 µs)
- **Right now box**: Pyodide 314.0.8, Python 3.14.2, NumPy 2.4.6 (18 May 2026), newest 2.5.5 (15 Nov 2026), 2.6.0rc1 (8 Dec 2026), PyTorch 2.16.0 (17 Dec 2026), `int32` in the browser.
- **Links with line anchors**: picoGPT `gpt2.py` L10, L21, L35, L75, L91 at commit `dfb5df89…`; nanoGPT `model.py` L67, L69 at `f08abb45…`; gist `min-char-rnn.py` L40; makemore video at 36:17 (2177 s), 1:13:53 (4433 s), 1:18:46 (4726 s).

## Notes for later stages

**Time estimate.** The core is probably 22 to 25 minutes, not 15 to 20. It was trimmed once (two predict questions dropped, gaps cut in steps 1 and 2, text moved to Go deeper), and it is still about 2,000 visible words against about 930 in the reference lesson. `minutes` is set to 20. If Stage 3 confirms the overrun, the two cheapest cuts are Break it experiment 3 (`*` vs `@`, which could move to Go deeper beside "Reading the two shape errors") and the `i1-make` cell in The idea.

**Things that differ from the brief.**

- **Five Code along steps**: 1 shapes/reshape/`.T`, 2 indexing and lookup by a list of ids, 3 loop 1 (`w - lr * g`), 4 loop 2 (cosine similarity with `@` and `axis`), 5 loop 3 (softmax with `keepdims`).
- **No In the wild card.** No company case with a solid primary source fits.
- **A shape error raised in the reader's own demo line shows NumPy's raw message, not a check message** (the check never runs). Steps 4 and 5 and exercises d3 and d6 therefore carry a hint that decodes the exact message, and step 4 tells the reader to read the two shapes. The `try/except` in those checks only matters if the demo line is edited.
- **Integer dtype is `int32` in the browser and `int64` in CI.** Pyodide is a 32-bit build. No cell prints or asserts an integer dtype; the Right now box states the difference. Keep it that way in any new cell.
- **`np.argsort(..., descending=True)` does not exist in 2.4.6** (added in 2.5). The lesson uses `[::-1]` and says why. Do not "modernise" it while the site's Pyodide ships 2.4.6.
