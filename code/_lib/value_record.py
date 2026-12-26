"""A number that remembers how it was made. Used by 1-neural-networks/backprop-build-micrograd-1.

The idea and the name `Value` come from Andrej Karpathy's micrograd (MIT licence, 2020,
https://github.com/karpathy/micrograd). The code here is our own, and smaller: it only records.
The next lesson adds slopes and the walk back (code/_lib/value_engine.py).
"""

OPS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b}


def lift(other):
    """A plain number becomes a Value. A Value stays the same object."""
    return other if isinstance(other, Value) else Value(other)


class Value:
    def __init__(self, data, parents=(), op="", name=""):
        self.data = data                  # the number
        self.parents = tuple(parents)     # the Values it was made from, in order. A tuple: a set would lose one
        self.op = op                      # which operation made it
        self.name = name                  # only for reading

    def __add__(self, other):
        other = lift(other)
        return Value(self.data + other.data, (self, other), "+")

    def __sub__(self, other):
        other = lift(other)
        return Value(self.data - other.data, (self, other), "-")

    def __mul__(self, other):
        other = lift(other)
        return Value(self.data * other.data, (self, other), "*")

    def __radd__(self, other):            # 1 + a
        return lift(other) + self

    def __rsub__(self, other):            # 1 - a
        return lift(other) - self

    def __rmul__(self, other):            # 2 * a
        return lift(other) * self

    def __repr__(self):
        return f"Value({self.data}, op={self.op!r}, name={self.name!r})"


def formula(v):
    """The record, read back as text."""
    if not v.parents:
        return v.name or str(v.data)
    left, right = v.parents
    return f"({formula(left)} {v.op} {formula(right)})"


def replay(v, changed):
    """The number v would hold if the Values in `changed` held other numbers. Nothing is modified."""
    if v in changed:
        return changed[v]
    if not v.parents:
        return v.data
    left, right = v.parents
    return OPS[v.op](replay(left, changed), replay(right, changed))


def slope(out, v, h=0.001):
    """How fast `out` moves when `v` moves, measured by nudging v both ways."""
    return (replay(out, {v: v.data + h}) - replay(out, {v: v.data - h})) / (2 * h)


def everything_behind(v):
    """Every Value in the record of v, each one once. A stack instead of recursion, so depth does not matter."""
    seen, todo = {v}, [v]
    while todo:
        for parent in todo.pop().parents:
            if parent not in seen:
                seen.add(parent)
                todo.append(parent)
    return seen


def tiny_model(w=2.0, x=3.0, b=1.0, target=10.0):
    """One prediction and its loss. Returns every Value by name."""
    w, x, b, t = Value(w, name="w"), Value(x, name="x"), Value(b, name="b"), Value(target, name="t")
    wx = w * x
    pred = wx + b
    error = pred - t
    loss = error * error
    return {"w": w, "x": x, "b": b, "t": t, "wx": wx, "pred": pred, "error": error, "loss": loss}
