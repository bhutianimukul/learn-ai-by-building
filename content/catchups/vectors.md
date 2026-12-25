---
id: vectors
title: Vectors
lesson: 0-start/embeddings-map~a-list-of-numbers-is-a-position
check: A vector holds 384 numbers. How many dimensions does it have?
answer: 384|384 dimensions
---
A vector is a list of numbers of a fixed size, read as a position. `[3, 4]` is the point 3 steps along the first direction and 4 along the second. You can also picture it as an arrow from `[0, 0]` to that point.

The count of numbers is the number of **dimensions**. Two fit on paper. Models use hundreds or thousands, and the arithmetic does not change.

The **length** of a vector is how long that arrow is: square each number, add them up, take the square root.

| Vector | Dimensions | Length |
|---|---|---|
| `[3, 4]` | 2 | √(9 + 16) = 5 |
| `[1, 2, 2]` | 3 | √(1 + 4 + 4) = 3 |
| `[0.6, 0.8]` | 2 | √(0.36 + 0.64) = 1 |

In Python a vector is a plain list of numbers, and in NumPy it is an array with one axis. Machine learning turns everything into vectors: a token, a sentence and an image each become one. Two things can then be compared by asking whether their vectors point the same way.
