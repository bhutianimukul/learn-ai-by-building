---
id: python-slicing
title: Python slices
lesson: 0-start/just-enough-python~slices
check: a = [10, 20, 30, 40]. What is a[1:]? Write it as a list.
answer: 20 30 40|[20, 30, 40]|(20, 30, 40)
---
`a[start:stop]` copies out part of a list: the items from position `start` up to, but not including, `stop`. An empty side means "from the start" or "to the end". A negative number counts from the right.

| With `a = [10, 20, 30, 40]` | You get |
|---|---|
| `a[1:]` | `[20, 30, 40]` (all but the first) |
| `a[:-1]` | `[10, 20, 30]` (all but the last) |
| `a[-2:]` | `[30, 40]` (the last two) |
| `a[-1]` | `40` (one item, not a list) |

A slice that runs past the end is not an error: `a[2:99]` is `[30, 40]`. A single position past the end is: `a[9]` raises `IndexError`.
