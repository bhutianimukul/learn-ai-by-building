---
id: numpy-shapes
title: Arrays and shapes
lesson: 0-start/just-enough-numpy~a-grid-of-numbers-with-a-shape
check: How many numbers does an array of shape (3, 4) hold?
answer: 12|twelve
---
A NumPy array is a grid of numbers, all of the same type. Its **shape** lists how many numbers there are along each direction (each **axis**): rows first, then columns.

| Array | Shape | What it is |
|---|---|---|
| `np.array([7, 8, 9])` | `(3,)` | one axis of 3 numbers |
| `np.array([[1, 2, 3], [4, 5, 6]])` | `(2, 3)` | 2 rows, 3 columns |
| `np.zeros((4, 1))` | `(4, 1)` | 4 rows, 1 column |

`(3,)`, `(3, 1)` and `(1, 3)` hold the same three numbers and are three different shapes. `a.reshape(3, 2)` keeps the numbers in reading order and moves the line breaks. `a.T` swaps rows and columns. People also say vector (one axis), matrix (two) and tensor (any number) for the same thing.
