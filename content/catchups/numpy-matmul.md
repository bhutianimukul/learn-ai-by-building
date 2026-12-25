---
id: numpy-matmul
title: The @ operator
lesson: 0-start/just-enough-numpy~multiply-and-add-with
check: What is the shape of X @ W when X is (5, 8) and W is (8, 2)?
answer: (5, 2)|5, 2|5,2|(5,2)|5 2|5x2|5 by 2
---
For two lists of the same length, `a @ b` multiplies the numbers in matching positions and adds the results: `[1, 2, 3] @ [4, 5, 6]` is `1*4 + 2*5 + 3*6 = 32`. This is a dot product. For tables, `A @ B` does that for every row of `A` against every column of `B`.

The shape rule: **the inner sizes must match, and they vanish.**

```
(n, k) @ (k, m)  →  (n, m)
(n, k) @ (k,)    →  (n,)        one number per row
```

`*` is different: it multiplies matching cells and keeps the grid. With more than two axes, `@` applies the rule to the last two and carries the others along.
