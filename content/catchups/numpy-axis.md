---
id: numpy-axis
title: axis and keepdims
lesson: 0-start/just-enough-numpy~which-axis-disappears
check: x has shape (4, 3). What is the shape of x.sum(axis=0)?
answer: (3,)|3,|(3)|3
---
`sum`, `mean`, `max` and `argmax` can work along one axis. **The axis you name is the one that disappears from the shape.**

| Call | `(4, 3)` becomes | You get |
|---|---|---|
| `x.sum(axis=0)` | `(3,)` | one total per column (the rows are collapsed) |
| `x.sum(axis=1)` | `(4,)` | one total per row |
| `x.sum(axis=1, keepdims=True)` | `(4, 1)` | the same totals, with the axis kept as size 1 |
| `x.sum()` | a single number | the total of everything |

`axis=-1` means the last axis. Use `keepdims=True` whenever the result will be combined with the array it came from, for example `x / x.sum(axis=1, keepdims=True)`, which makes every row add up to 1.
