---
id: numpy-indexing
title: Picking rows, columns and cells
lesson: 0-start/just-enough-numpy~picking-cells-rows-and-columns
check: E has shape (4, 3). What is the shape of E[[3, 0, 3]]?
answer: (3, 3)|3, 3|3,3|(3,3)|3 3|3x3|3 by 3
---
Square brackets on an array take one entry per axis, separated by a comma: the row first, then the column. A bare `:` means "all of them".

| You write | You get | Shape, if `a` is `(4, 3)` |
|---|---|---|
| `a[1, 2]` | the cell in row 1, column 2 | a single number |
| `a[1]` | row 1 | `(3,)` |
| `a[:, 0]` | column 0 | `(4,)` |
| `a[1:3]` | rows 1 and 2 | `(2, 3)` |
| `a[[3, 0, 3]]` | rows 3, 0 and 3 | `(3, 3)` |
| `a[a > 2]` | the cells where the test is true | one axis |

A list in the brackets picks one row per item, repeats included. That is how a model turns token ids into rows of numbers: `table[ids]`. A slice such as `a[1:3]` shares memory with `a`, so writing to it changes `a`. A list or a test in the brackets makes a copy.
