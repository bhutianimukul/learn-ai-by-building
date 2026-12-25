---
id: dot-product
title: Dot product
lesson: 0-start/embeddings-map~the-dot-product
check: What is [1, 2] · [3, 4]?
answer: 11|eleven
---
Take two lists of numbers of the same size. Multiply the numbers in matching positions, then add the results. One number comes out.

```
[1, 2, 3] · [4, 5, 6]  =  1×4 + 2×5 + 3×6  =  32
```

It is large when both lists are large in the same positions, zero when they have nothing in common (`[1, 0] · [0, 5] = 0`), and negative when they pull in opposite directions (`[1, 0] · [-2, 0] = -2`). So it works as a score for how much two lists agree.

```python
def dot(a, b):
    return sum(x * y for x, y in zip(a, b))
```

In NumPy it is `a @ b`. One warning: the result also grows when either list is simply bigger. `[2, 4, 6] · [4, 5, 6]` is 64, twice the 32 above, though `[2, 4, 6]` points the same way as `[1, 2, 3]`. Cosine similarity removes that effect.
