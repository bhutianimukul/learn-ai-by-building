"""A small autograd engine: a number that remembers how it was made, and sends slopes back.

Used by 1-neural-networks/backprop-build-micrograd-2. The idea, the name `Value` and the method
name `backward` come from Andrej Karpathy's micrograd (MIT licence, 2020,
https://github.com/karpathy/micrograd). The code is our own. The main difference: here each
operation stores its local slopes as plain numbers when it runs. micrograd stores a small
function per operation. Karpathy's later microgpt stores numbers too.
"""


def lift(other):
    """A plain number becomes a Value. A Value stays the same object."""
    return other if isinstance(other, Value) else Value(other)


class Value:
    def __init__(self, data, parents=(), op="", slopes=(), name=""):
        self.data = data                  # the number
        self.parents = tuple(parents)     # the Values it was made from
        self.op = op                      # which operation made it
        self.slopes = tuple(slopes)       # one local slope per parent
        self.name = name                  # only for reading
        self.grad = 0.0                   # how fast the final output moves when this moves

    def __add__(self, other):
        other = lift(other)
        return Value(self.data + other.data, (self, other), "+", (1.0, 1.0))

    def __sub__(self, other):
        other = lift(other)
        return Value(self.data - other.data, (self, other), "-", (1.0, -1.0))

    def __mul__(self, other):
        other = lift(other)
        return Value(self.data * other.data, (self, other), "*", (other.data, self.data))

    def __pow__(self, n):                 # n is a plain number, not a Value
        return Value(self.data ** n, (self,), f"**{n}", (n * self.data ** (n - 1),))

    def relu(self):                       # keep a positive number, turn a negative one into 0
        on = self.data > 0
        return Value(self.data if on else 0.0, (self,), "relu", (1.0 if on else 0.0,))

    def __truediv__(self, other):
        return self * lift(other) ** -1

    def __neg__(self):
        return 0 - self

    def __radd__(self, other):
        return lift(other) + self

    def __rsub__(self, other):
        return lift(other) - self

    def __rmul__(self, other):
        return lift(other) * self

    def __rtruediv__(self, other):
        return lift(other) / self

    def backward(self):
        """Fills .grad of every Value that self was made from."""
        self.grad = 1.0
        for v in reversed(in_order(self)):
            for parent, slope in zip(v.parents, v.slopes):
                parent.grad += slope * v.grad

    def __repr__(self):
        return f"Value({self.data}, grad={self.grad})"


def in_order(out):
    """Every Value behind `out`, once, each one after all of its parents. No recursion, so any depth works."""
    order, seen, todo = [], set(), [(out, False)]
    while todo:
        v, parents_done = todo.pop()
        if parents_done:
            order.append(v)
        elif v not in seen:
            seen.add(v)
            todo.append((v, True))        # come back to v when its parents are finished
            todo.extend((parent, False) for parent in v.parents)
    return order


def nudge(f, numbers, h=1e-4):
    """The slope of f for each of its inputs, measured on plain numbers. No Value is involved."""
    slopes = []
    for i in range(len(numbers)):
        up, down = list(numbers), list(numbers)
        up[i] += h
        down[i] -= h
        slopes.append((f(*up) - f(*down)) / (2 * h))
    return slopes


def squared_error(w, x, b, t):
    """The loss of the tiny model. Works on plain numbers and on Values."""
    error = w * x + b - t
    return error * error


def tiny_model(w=2.0, x=3.0, b=1.0, target=10.0):
    """The same computation with every step kept by name."""
    w, x, b, t = Value(w, name="w"), Value(x, name="x"), Value(b, name="b"), Value(target, name="t")
    wx = w * x
    pred = wx + b
    error = pred - t
    loss = error * error
    made = {"w": w, "x": x, "b": b, "t": t, "wx": wx, "pred": pred, "error": error, "loss": loss}
    for name, v in made.items():
        v.name = name
    return made
