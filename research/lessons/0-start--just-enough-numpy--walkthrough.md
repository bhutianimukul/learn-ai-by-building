# Beginner walk-through: 0-start/just-enough-numpy

Stage 3, 2026-12-25. Done in the built-in browser at 1280 × 800 and 390 × 844, as a senior engineer who knows no NumPy and opened this lesson directly. Page runtime: Python 3.14.2, NumPy 2.4.6.

**Result:** the core was about 28 to 30 minutes and is now about 20. All 18 cells behave from a clean state. The console is clean. No sideways scroll at 390 px. Both Must fix and all seven Should fix from the claim check are applied. Both calls the builder left are made.

## Time

Measured on the rendered page: words a reader must read between Predict and the end of Break it, counting tables, code blocks and hand notes, and not counting cells, reveals and "why" boxes.

| | Before | After | Reference lesson |
|---|---|---|---|
| Visible words in the core | 1,885 | about 1,470 | 896 |
| Code along cells | 5 | 3 | 5 |
| Break it experiments | 3 | 2 | 3 |
| Longest run of words without something to do | 383 | about 220 (105 of prose, the rest a table, a code block and a hand note) | 160 |

Honest estimate after the changes, reading at about 240 words a minute and with one wrong answer in two of the three cells:

| Part | Minutes |
|---|---|
| Opening and Predict | 1.0 |
| Play (two tries, the flow) | 3.2 |
| The idea (two questions, the axis flow, the `@` box) | 6.2 |
| Code along (three cells) | 6.3 |
| Break it (two experiments, one catch-up card) | 3.6 |
| **Total** | **about 20** |

It is at the limit, not under it. A reader who gets every cell wrong once and tries every fix will take 22 to 23 minutes. `minutes: 20` stays.

The author's estimate of 22 to 25 was low because it left out the reveals and "why" boxes (about 520 words), the two catch-up cards that open for a reader who skipped the Python lesson, and the time to read 30 to 45 lines of code in each cell.

## What moved to Go deeper

| Was in the core | Now |
|---|---|
| `i1-make` cell (ways to make an array) and the dtype sentence | Go deeper, "Making arrays and changing their shape", cell `d-make` |
| Step 1 (reshape, `.T`, `[:, None]`) | Same section, as an exercise, cell `d-shape` |
| Step 2 (indexing, the lookup by a list of ids), its table and the embedding-table paragraph | Go deeper, "Picking cells, rows and columns", cell `d-index` |
| Break it experiment 3 (`*` where `@` was meant) | Go deeper, "`*` where you meant `@`", after "Reading the two shape errors", cell `d-star-at`, question `d-star-p` |
| The full view-or-copy table (`.T`, reshape, a test in the brackets) | Go deeper, "How an array is stored". The core keeps a four-line version. |
| `axis=-1` sentence | In real models, where `axis=-1` first appears |
| The `D @ q` worked example | Code along step 2, after the cell that prints it |
| The second question on the `@` shape (`i-matmul`) | Removed. The new `@` box and recall question 2 cover it. |

The core now has exactly the three loops the plan names. Code along steps are renumbered 1 to 3.

**Cell ids changed.** `s3-loop1` → `s1-loop1`, `s4-loop2` → `s2-loop2`, `s5-loop3` → `s3-loop3`, `i1-make` → `d-make`, `s1-shape` → `d-shape`, `s2-index` → `d-index`, `b3-cell` → `d-star-at`. The code in the cells is unchanged except for three comments.

## What the beginner hit, and the fix

| Where | Problem | Fix |
|---|---|---|
| Play | "axes" used before "axis" was explained. | Play now defines axis in one sentence, with the glossary term. |
| Play, try 3 | `@` was used two sections before it was explained, and the swap showed NumPy's long matmul message with no decoding. After try 3 the flow below ran on a failed `@`, under the title "Broadcasting". | Try 3 is gone from Play. The two tries left end on `(4, 3) + (4, 1)`, which is a good input for the flow. |
| `np-broadcast` flow | The shape question came when the result boxes were already drawn (builder's call a). | Asked right after "Line them up on the right", before any axis is compared. Checked: a wrong answer gets the reveal, and the next steps then show why. On a failing input the "Do 3 and 4 fit?" question is unchanged. |
| The idea | 341 and 383 words in a row with nothing to do. | Rewritten. Each sub-section now has an activity: a question on `a * 2`, the axis flow, a question on subtracting row means, and a second `<np-shapes>` box that opens on `(2, 3) @ (3, 4)`. |
| The idea, `@` | Matrix multiplication was told, not shown. The matmul error was decoded only in Go deeper. | The `@` box shows the row and column behind each result cell (`0·1 + 1·5 + 2·9 = 23`). Pressing Swap shows the real message, and the next sentence says which part to read: `(size 2 is different from 4)`. |
| The idea, Broadcasting | The broadcast error text was not shown where the rule is taught. | The failing case now quotes `operands could not be broadcast together with shapes (4,3) (4,)` and says how to read it. |
| The idea | `np` was never explained outside a cell. | One sentence: `import numpy as np`. |
| "Which axis disappears" | The rule was stated; the picture and table came before the reader had seen it happen. | One working rule in words ("write the shape, cross out the size at the position you name"), then the flow, then the table as a summary. In the flow, wrong answers to both questions get a clear reveal. |
| Hand note, Broadcasting | Mentioned `totals[:, None]`, which the core no longer teaches. | Now reads "keepdims=True gives (4, 1)". |
| Code along step 2 | The text said to "read the two shapes in the message", but `q @ D` gives the matmul message, which names no shapes that way. | Text now points to hint 3, which decodes all three messages a reader can get: `(3,2) (3,)`, `(3,) (2,)` and the matmul one. Each was produced and matched. |
| Break it 2 | The Python slices card says a slice "copies out"; the experiment shows it does not (builder's call b). | The card now sits just before experiment 2 with the line "The card says a slice copies part of a list out. Keep that in mind: experiment 2 tests it on an array." The "why" then says both are true: a list slice is a copy, an array slice is a view. The Python card itself is not edited. |
| Break it 2 | The "why" table used `.T`, reshape and `a[:, 0]`, none of them taught in the core now. | Short table in the core, full table in Go deeper. |
| Break it 1 | | The type-signature comparison moved here from The idea, because this experiment is the "silent type conversion" it describes. |
| `d7-einsum` | `A @ A` raised the raw matmul message and no hint decoded it. | New third hint quotes the end of the message and gives the cause. |
| `d6-forward` | `W @ X` also raises the raw matmul message (the builder had not tried it). | Hint 2 now covers it. |
| Phone | Two code blocks scrolled sideways inside their boxes, hiding the result column. | Both reformatted to fit 348 px. |
| Phone | The summary note was drawn 720 units wide, so its text was under 10 px at 390 px. The reference note is 480 wide. | Redrawn 480 wide, same content. Text is now about 14 px on a phone. |

Terms checked for use before explanation: vector, matrix and tensor are explained together in The idea; dot product and matrix multiplication at `@`; softmax and token in step 3; embedding table and logits are glossary terms where they first appear (In real models). None is used earlier.

## Claim check applied

| Item | Change |
|---|---|
| Must fix 1 | Right now box: the NEP 50 sentence replaced with the wording from the check file. Comment in `d2-float32` now says "does not widen a float32". Exam rubric 6 reworded to match. |
| Must fix 2 | The einsum quotation no longer stands as the rule. The text now says it describes strings without `->`, and that with an arrow `b` is repeated and kept. |
| Should fix 1 | "The written-out version of attention in Karpathy's nanoGPT is ..." |
| Should fix 2 | PyTorch table: "`a.T`, for a table", with the difference for more axes. |
| Should fix 3 | Five PyTorch 2.16 pages added to `sources`. Each was fetched and returned 200 with the right title. |
| Should fix 4 | "It is tempting to answer 4", "a very common NumPy bug", "Other libraries copied this design", "Much training code". The "nearly always writes -1" sentence is removed: In real models now says only what `axis=-1` means. |
| Should fix 5 | Cosine similarity: "-1 when they point opposite ways" in the lesson and the glossary. Run in the page: `[1, 0]` and `[3, 4]` against `[-3, -4]` give -0.6 and -1. |
| Should fix 6 | The chapter title now includes "efficiency!" in the lesson and in the resource entry. |
| Should fix 7 | Four resource entries now point at the NumPy 2.4 manual. Each page was fetched; the descriptions still match. |

## New statements, and what supports them

All were run in the page's own Python. None comes from outside the claims sheet's subject matter.

- `np.array([1, 2, 3]) * 2` is `[2 4 6]`; the list `[1, 2, 3] * 2` is `[1, 2, 3, 1, 2, 3]`.
- For `x` of shape `(5, 2)`: `x - x.mean(axis=1)` raises `shapes (5,2) (5,)`; with `keepdims=True` it works and every row mean becomes 0; `x - x.mean(axis=0)` runs and removes the column means.
- `(3, 4) @ (2, 3)` ends `(size 2 is different from 4)`; `q @ D` in step 2 ends `(size 3 is different from 2)`; `W @ X` in `d6` ends `(size 2 is different from 4)`.
- `v[:, None]` turns `(3,)` into `(3, 1)`.

## Cells, final run from a clean state

Stored answers and code for this lesson were cleared, the page reloaded with the cache bypassed, and every cell run. The run was repeated in a fresh tab after the shared components changed.

| Cell | Starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-loop1` | fails (gap) | passes | a list comprehension; `w + lr * g`; `w -= lr * g`: each gets its own message |
| `s2-loop2` | fails | passes | `D * q`; `axis=0`; `q @ D`: NumPy's message, decoded by hint 3 |
| `s3-loop3` | fails | passes | `axis=0` with and without `keepdims` (check message); `axis=1` without (NumPy's message, hint 3) |
| `b1-cell` | runs; the fix gives `[1. 1. 1.]` | | |
| `b2-cell` | runs; `.copy()` and the list version leave `data` alone | | |
| `d-make` | runs | | |
| `d-shape` | fails | passes | sizes swapped; `reshape(4, 3)` for `.T` |
| `d-index` | fails | passes | `E[0]`; `E[3, 0]` |
| `d0-strides` | runs | | |
| `d1-memory` | fails | passes | `cells + size` |
| `d2-float32` | runs | | |
| `d-star-at` | raises the `ValueError` the text names, line 6; the fix prints `(2, 2)` and both square results | | |
| `d3-softmax` | fails | passes | no `keepdims`; `axis=0` |
| `d4-topk` | fails | passes | `[-k:]` |
| `d5-where` | runs | | |
| `d6-forward` | fails | passes | `X * W`; `W @ X`; argmax over axis 0 |
| `d7-einsum` | fails | passes | `A @ A`; sum over axis 0 with `A.T @ A` |
| `d8-tiny` | runs | | |

Timings seen: loop 1 64 to 78 times, loop 2 44 to 50 times, loop 3 18 to 83 times. They agree with the wording. One thing worth knowing: a list comprehension over the arrays in step 1 is slower than the plain loop ("about 0 times faster"), and the check still explains the real mistake.

Also checked by interaction: Predict, Play, The idea, Code along, Break it, In real models, Go deeper and Summary note all tick. Both "why" boxes open after predict and run. Both flows reach step 9 of 9 at both widths.

## Files changed

- `lessons/0-start/just-enough-numpy.md`
- `widgets/just-enough-numpy.js`: the shape question moved; `<np-shapes start="(2, 3) @ (3, 4)">` sets the opening shapes and operation.
- `content/notes/0-start/just-enough-numpy.html`: redrawn 480 wide.
- `content/catchups/numpy-indexing.md`: anchor is now `~picking-cells-rows-and-columns`. The heading exists in the page with that id.
- `exams/0-start/just-enough-numpy.md`: question 10 says "step 1"; rubric 6 reworded. Every other question is still answered by the lesson: questions 1, 7 and 11 now draw on Go deeper and In real models.
- `content/glossary.json` (cosine similarity) and `content/resources.json` (five entries), both through `tools/add.py`.

Not edited: `js/py/*`, `css/site.css`, shared components, the Python catch-up cards, other lessons, `code/_lib/llm.py`, the full script (it names no step numbers).

## Left for others

- **Claims sheet.** Its list "Numbers and outputs quoted in the prose" still files items under the old step numbers and under Break it 3. The numbers are unchanged.
- **Flow height on a phone.** The player reserves the height of its tallest step, so both flows show blank space on short steps. Shared player; not changed.
- **`<np-shapes>` on a phone** is about 1,150 px tall when it shows three grids. It is now on the page twice.
- **Changing the shapes while a flow is part-way** keeps the step number, so the reader can land on a question for the new shapes. Shared player behaviour.
- **One browser notice**, "ResizeObserver loop completed with undelivered notifications", appeared once when the window was resized from 1280 to 390 with every collapsed section forced open. It does not appear on a normal load at either width.
- **Exam.** The learner stage should run again: indexing, reshape and `*` against `@` moved, and the core lost a question.
