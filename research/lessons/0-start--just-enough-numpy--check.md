# Claim and link check: `0-start/just-enough-numpy`

Checked 25 December 2026. Pages were fetched with `curl` and read as text. Code lines were compared with the raw files at the pinned commits. NumPy error strings and signatures were checked in the `v2.4.6` source. Nothing was installed or run, so printed outputs rest on the claims sheet's "Run" entries and on hand arithmetic.

## Must fix

1. **"A plain Python number no longer changes an array's dtype" (Right now box) is wrong.**
   - An integer array times `2.0` still becomes `float64`. NEP 50 keeps the *kind* of a Python scalar: int with float gives at least float64.
   - For arrays, `float32 array * 2.0` stayed `float32` before 2.0 too. NEP 50's table lists `array([1], uint8) + 1` as "unchanged". The changes it lists are for NumPy scalars and 0-D arrays (`uint8(1) + 2` was `int64`, now `uint8`; a `float32` array plus `float64(1.)` was `float32`, now `float64`).
   - Suggested: "A plain Python number takes the array's precision: a `float32` array times `2.0` stays `float32`. NumPy's own scalars now count: a `float32` array plus `np.float64(1)` gives `float64` (NumPy 1 kept `float32`). This is NEP 50, adopted in 2.0."
   - The `d2-float32` comment "a Python number does not change the dtype" is true for that line. "does not widen a float32" would be safer.
2. **einsum quote contradicts the table above it.** "Whenever a label is repeated it is summed" comes from the implicit-mode part of the docstring (example `'i,i'`, no `->`). In the explicit strings in the lesson, `b` in `"bnk,bkm->bnm"` is repeated and *not* summed. The lesson's own two rules are right. Drop the quote, or say it applies to strings without `->`. The same page says that in explicit mode "summing can be disabled or forced when required".

## Should fix

1. **nanoGPT attention.** "Karpathy's nanoGPT computes attention as `att = (q @ k.transpose...)`". Lines 67 and 69 are the `else:` branch ("manual implementation of attention"). When `self.flash` is true, line 64 calls `scaled_dot_product_attention` instead. Say "nanoGPT's written-out version computes...".
2. **PyTorch table, `a.T` to `t.transpose(-2, -1)`.** Equal only for two axes. NumPy's `.T` reverses all axes; `transpose(-2, -1)` swaps the last two. Say "for a table".
3. **PyTorch table sources.** The text says every row is from the PyTorch 2.16 docs or nanoGPT, but the pages for `torch.tensor`, `torch.unsqueeze`, `Tensor.view`, `torch.reshape` and `torch.matmul` are not in the front matter or the box. They open and support the rows. Add them to `sources`.
4. **Overclaims with no source.**
   - "Most people answer 4" (Predict reveal): no data. Say "Many people answer 4" or "It is tempting to answer 4".
   - "Getting this wrong is the most common NumPy bug": say "a very common".
   - "Every framework copied this design": the Harris paper says "several projects". Say "Other libraries copied this design".
   - "Real training code is written in PyTorch": say "Much training code".
   - "Real model code nearly always writes `-1`": say "often".
5. **Cosine similarity** (lesson and glossary): "1 when two rows point the same way and 0 when they share nothing" leaves out negative scores. Add "-1 when they point opposite ways".
6. **Makemore chapter title.** The description says "efficiency! vectorized normalization of the rows, tensor broadcasting". The lesson and the resource entry quote it without "efficiency!". Fine to keep if not presented as the exact title; otherwise add the word.
7. **Resources point at `numpy.org/doc/stable/`**, which is now the 2.5 manual, while the lesson cites and runs 2.4. All four open and match their descriptions. Pin to 2.4 if the course wants one version.

## Could not open

- `https://pypi.org/project/numpy/` returned a JavaScript bot challenge to `curl`. It was not a 404. Versions and dates were confirmed from PyPI's JSON API instead.
- Nothing else failed. The claims sheet's Nature URL is not linked in the lesson and was not retried.

## Checked claims

| Claim | Source opened | Result |
|---|---|---|
| Pyodide 314.0.8, Python 3.14.2, NumPy 2.4.6, wasm32 | lock file; Pyodide releases and changelog (13 Nov 2026); `js/` loads `v314.0.8` | OK (315.0.0 is only at alpha) |
| NumPy 2.4.6 on 18 May 2026; 2.5.5 on 15 Nov 2026; 2.6.0rc1 on 8 Dec 2026 | PyPI JSON; NumPy GitHub releases | OK |
| 2.0.0, 2.4.0, 2.5.0 release dates | PyPI JSON; numpy.org/news | OK |
| PyTorch stable docs 2.16; 2.16.0 on 17 Dec 2026 | stable redirect; PyPI JSON; GitHub release tag | OK |
| Scalar repr quote; NEP 51 `repr` only | 2.0.0 notes; NEP 51 | OK, word for word |
| Default integer quote | 2.0.0 notes | OK; `int32` in the browser rests on the claims sheet's run |
| `newshape` removed in 2.4 | 2.4.0 notes | OK |
| `descending=True` new in 2.5, absent in 2.4.6 | 2.5.0 notes; `v2.4.6` `fromnumeric.py` and `__init__.pyi` | OK |
| Array, shape, vector/matrix/tensor | quickstart; beginners' guide | OK |
| Broadcasting rule, four-axis example, "only conceptual" | broadcasting page | OK, word for word |
| `operands could not be broadcast together with shapes (4,3) (4,)` and the other shape pairs | `nditer_constr.c`, `common.c` | OK (no space after commas) |
| `matmul` error text and `(n?,k),(k,m?)->(n?,m?)` | `ufunc_object.c`, `generate_umath.py` | OK |
| `@` 1-D and N-D rules, "stack of matrices" quote, BLAS quote, no scalars, `dot` differs | matmul page; dot page | OK |
| Views and copies quotes; reshape view or copy | copies page; indexing page | OK, word for word |
| Strides, `shares_memory` results, `.T` view | copies page; arithmetic | Consistent; outputs rest on the sheet's run |
| `axis` removes that size, `keepdims` keeps size 1, `-1` is last | hand-checked against the shape rules | OK |
| `argsort` order, `b1`, `b3`, `d3` to `d7` numbers | hand arithmetic | OK |
| `float32` default dtype float64 vs float32; 2^24 behaviour | set_default_dtype page; arithmetic | OK; "6 and 15 digits" rests on the sheet's run |
| Memory sums: 153.6 MB, 307.2 MB, 76.8 billion cells, 307,200 MB, 400 MB | arithmetic | OK |
| picoGPT L9, L10, L21, L34, L35, L63, L75, L83, L91; 121 lines; loads released GPT-2 weights | raw file at `dfb5df8` (commit dated 17 Feb 2023) | OK, verbatim at those lines |
| nanoGPT L53, L67, L69, L71 | raw file at `f08abb4` (merge dated 14 Jun 2023) | Verbatim; see Should fix 1 |
| min-char-rnn L40, `#file-min-char-rnn-py-L40`, `xrange` | raw gist and gist page | OK |
| Mody: title, 30 Jan 2023, 60 lines, NumPy | blog post | OK |
| Makemore: title, 7 Sep 2022, 36:17, 1:13:53, 1:18:46 (`t=2177`, `4433`, `4726`) | video description | Times OK; see Should fix 6 |
| "Their design ... is so similar ..." and the API warning | video description | OK, word for word |
| PyTorch broadcasting quotes, dated 8 May 2026 | broadcasting notes | OK |
| `torch.sum` signature, `unsqueeze`, `view`, `from_numpy`, `tensor` arguments, `matmul` batch broadcasting | PyTorch 2.16 pages | OK |
| Harris et al. quotes, Nature 585, 357, 18 Jun 2020 | arXiv abstract | OK, word for word |
| "Module 1 repeats this lesson in PyTorch" | `PLAN.md` | OK |
| Internal lesson links (5) | `content/curriculum.json` | All ids exist |
| Resources: beginners' guide, quickstart, broadcasting, copies, CS231n, Alammar, Mody, makemore, Rougier (May 2017), Harris | each page | All open and match their descriptions |
| Glossary entries for this lesson | checked against the above | OK except cosine similarity (Should fix 5) |
| Catch-ups `numpy-axis`, `-broadcasting`, `-indexing`, `-matmul`, `-shapes` | checked against the above | OK |

## Claims with no source

General knowledge, reasonable to leave: the SQL and type-signature comparisons; list slicing copies; "logits" and "weights" definitions; softmax and cosine definitions; BLAS as "a long-established set of low-level routines"; browser Python slower than installed Python. Timings ("tens of times faster", "the plain list won at 3 numbers") rest on the claims sheet's own browser runs. The overclaims are in Should fix 4.

## Note for the orchestrator

The front matter names `widget: just-enough-numpy` and the text uses `<np-shapes>` and two flows. There is no `widgets/just-enough-numpy.js` yet (the Builder stage's file).
