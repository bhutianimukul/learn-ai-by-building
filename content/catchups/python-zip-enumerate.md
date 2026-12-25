---
id: python-zip-enumerate
title: zip, enumerate and range
lesson: 0-start/just-enough-python~zip-enumerate-and-range
check: ids = [5, 6, 7]. How many pairs does list(zip(ids, ids[1:])) hold?
answer: 2|two
---
Three tools that replace a loop with an index.

- `zip(a, b)` walks two lists side by side and gives one pair per step. It stops when the shorter list ends, without an error.
- `enumerate(a)` gives each item together with its position: `(0, first)`, `(1, second)`, and so on.
- `range(3)` is 0, 1, 2. The stop is not included.

```python
ids = [5, 6, 7]
list(zip(ids, ids[1:]))        # [(5, 6), (6, 7)]   each item with the next one
list(enumerate(ids))           # [(0, 5), (1, 6), (2, 7)]
for i, x in enumerate(ids):    # the pair is split into two names
    print(i, x)
```
