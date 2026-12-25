---
id: numpy-broadcasting
title: Broadcasting
lesson: 0-start/just-enough-numpy~broadcasting
check: What is the shape of an array of shape (3, 1) plus an array of shape (4,)?
answer: (3, 4)|3, 4|3,4|(3,4)|3 4|3x4|3 by 4
---
Broadcasting is how NumPy does arithmetic on two arrays of different shapes. Write the shapes one above the other, **lined up on the right**. Each pair of sizes must be **equal, or one of them must be 1**. A missing size counts as 1. A size of 1 is stretched to match the other.

```
(4, 3) + (   3)   →  (4, 3)     works: the row is copied down
(4, 3) + (   4)   →  error      3 against 4
(4, 3) + (4, 1)   →  (4, 3)     works: the column is copied across
(3, 1) + (   4)   →  (3, 4)
```

So a per-row array must have shape `(n, 1)`, not `(n,)`. You get that shape with `keepdims=True` or with `v[:, None]`. On a square table the wrong shape raises no error and gives wrong numbers.
