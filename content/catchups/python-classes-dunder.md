---
id: python-classes-dunder
title: Python classes and dunder methods
lesson: 0-start/just-enough-python~a-class-with-dunder-methods
check: Which method does Python call when you write a + b for two objects of your class?
answer: __add__|add|a.__add__(b)|__add__()
---
A class groups data with the functions that work on it. Methods whose names begin and end with two underscores ("dunder" methods) are called by Python itself, at set moments.

```python
class Value:
    def __init__(self, data):        # runs for Value(2.0); self is the new object
        self.data = data
    def __repr__(self):              # the text that print() shows
        return f"Value({self.data})"
    def __add__(self, other):        # runs for a + b
        return Value(self.data + other.data)

print(Value(2.0) + Value(3.5))       # Value(5.5)
```

`self` is the object itself, written out as the first parameter of every method. It is `this` in Java or JavaScript. Fields such as `data` are not declared anywhere. They exist once `__init__` assigns them.
