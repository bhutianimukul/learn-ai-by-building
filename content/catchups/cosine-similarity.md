---
id: cosine-similarity
title: Cosine similarity
lesson: 0-start/embeddings-map~length-then-cosine
check: What is the cosine similarity of [1, 0] and [0, 5]?
answer: 0|zero|0.0
---
A score for how much two lists of numbers point the same way, however big the numbers in them are. Multiply matching positions and add (the dot product), then divide by both lengths. The length of a list is the square root of the sum of its squares.

```
cosine(a, b)  =  (a · b) / (length of a × length of b)
```

The result is always between −1 and 1. **1** means the same direction, **0** means nothing in common (a right angle), **−1** means exactly opposite.

By hand, for `[3, 4]` and `[4, 3]`: the dot product is `3×4 + 4×3 = 24`. Each length is √(9 + 16) = 5. So the score is 24 / (5 × 5) = **0.96**.

Doubling a list does not change the score: `[1, 2]` and `[2, 4]` score exactly 1. When both lists already have length 1, as most embeddings do, the division does nothing and the cosine is simply the dot product.

The score ranks things. It is not a percentage: what counts as "high" depends on the model that made the numbers.
