---
id: python-comprehensions
title: Python comprehensions
lesson: 0-start/just-enough-python~comprehensions
check: What is [x * 2 for x in [1, 2, 3] if x > 1]? Write it as a list.
answer: 4 6|[4, 6]|(4, 6)
---
A comprehension builds a list or a dict from a loop, in one expression. Read it from the middle: the loop first, then the `if`, then the part at the front, which is what gets kept.

```python
[x * 10 for x in [5, 6, 7] if x > 5]      # [60, 70]
{w: len(w) for w in ["cat", "on"]}        # {'cat': 3, 'on': 2}
```

The first line is the same as this loop:

```python
out = []
for x in [5, 6, 7]:
    if x > 5:
        out.append(x * 10)
```

In JavaScript the first line would be `[5, 6, 7].filter(x => x > 5).map(x => x * 10)`.
