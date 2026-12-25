---
id: python-assert
title: assert
lesson: 0-start/just-enough-python~step-5-f-strings-and-assert
check: A program reaches the line assert 2 + 2 == 5, "bad sum". Does it carry on, or stop?
answer: stop|stops|it stops|stopped|the program stops|error|assertionerror|it raises assertionerror
---
`assert condition, "message"` states something that must be true at that point. If the condition is true, nothing happens. If it is false, the program stops with an `AssertionError` and shows the message.

```python
total = 0.9
assert abs(total - 1) < 1e-9, f"These probabilities add up to {total}, not 1."
# AssertionError: These probabilities add up to 0.9, not 1.
```

Every exercise in this course is checked with lines like this, and the message is what you read when a check fails. Compare decimal numbers with a small gap, as above, and not with `==`: `0.1 + 0.2 == 0.3` is `False`.
