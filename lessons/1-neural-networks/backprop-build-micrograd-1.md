---
id: 1-neural-networks/backprop-build-micrograd-1
title: Backpropagation 1: a value that remembers
build: A `Value` class that behaves like a number and records how it was made. You read its record back in two ways, as a formula and as a calculation you can run again with one number changed.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["python-classes-dunder", "slope-by-nudging"]
widget: backprop-build-micrograd-1
sources:
  - Karpathy, micrograd (engine.py and README) | https://github.com/karpathy/micrograd | 2020-04-18, opened 2026-12-26
  - Karpathy, The spelled-out intro to neural networks and backpropagation (building micrograd) | https://www.youtube.com/watch?v=VMj-3S1tku0 | 2022-08-16
  - PyTorch 2.16, Autograd mechanics | https://docs.pytorch.org/docs/2.16/notes/autograd.html | opened 2026-12-26
  - PyTorch tutorial, Automatic Differentiation with torch.autograd | https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html | opened 2026-12-26
  - PyTorch 2.16, Frequently Asked Questions | https://docs.pytorch.org/docs/2.16/notes/faq.html | opened 2026-12-26
  - PyTorch 2.16, torch.no_grad | https://docs.pytorch.org/docs/2.16/generated/torch.no_grad.html | opened 2026-12-26
---

A neural network learns by asking one question about each of its numbers: if I move this number a little, does the error go up or down, and how fast? To answer it for every number at once, a program needs to know how the error was made. A plain number cannot say. `9.0` is only `9.0`.

So in this lesson you build a number that can: a class called `Value`. It adds and multiplies like a number, and each result keeps a note of what it was made from. In the [next lesson](#/l/1-neural-networks/backprop-build-micrograd-2) you follow those notes backwards, and the answers come out.

The idea and the name `Value` come from Andrej Karpathy's [micrograd](https://github.com/karpathy/micrograd), a teaching engine of about 100 lines. The code here is written for this course, and you type the lines that matter.

### What runs on this page

- **Your own class**, in plain Python. Nothing is trained, and no model runs.
- **PyTorch does not run in the browser.** Everything said about it here comes from its documentation, and we did not run it.

## Predict

This is the smallest useful model. It has two numbers of its own, `w` and `b`. It gets an input `x` and makes a prediction. The right answer was 10, so we compute how wrong it was. That last number is called the [[loss]].

```python
w, x, b, target = 2.0, 3.0, 1.0, 10.0
pred  = w * x + b          # 7.0
error = pred - target      # -3.0
loss  = error * error      # 9.0
```

<predict-q id="p-float" kind="choice">

You hand only `loss` to another function. It wants to know whether raising `w` would raise or lower the loss. What can it find out from `loss`?

- That `loss` came from `error * error`
- That `w` was involved, but not how
- <span data-correct>Nothing. It received the number 9.0 and no more</span>

<div slot="reveal">

**Nothing.** Python computed the answer and threw the steps away. The same `9.0` could have come from `4.5 + 4.5`.

You know how it was made, because you can see the code. The function cannot. The class you build now carries that knowledge along with the number.

</div>
</predict-q>

## Play

The box runs those lines with `Value` objects instead of plain numbers. Each row is one object. Three things to try:

1. `loss` is chosen. Read what it remembers. How many parents does it have, and what is odd about them?
2. Choose `error`, then `pred`, then `wx`. You are walking back through the program without looking at the code.
3. Set `w` to 3. Which rows turn green, and what is the loss now?

<value-record id="record"></value-record>

The player builds the same record one line at a time, with your numbers. It asks you two questions.

<flow-player flow="value-record-built" input-from="#record" title="Each line leaves a Value behind"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 262" role="img" aria-label="A plain number holds 9.0 and nothing else. A Value holds data 9.0, the operation times, and its parents: error and error.">
  <text x="14" y="30" font-size="20">a float</text>
  <path class="ink" d="M14 42 L96 40 L97 76 L15 78 Z"/>
  <text x="34" y="67" font-size="21">9.0</text>
  <text x="14" y="124" font-size="20">a Value</text>
  <path class="ink" d="M14 136 L254 133 L256 232 L15 234 Z"/>
  <text x="28" y="162" font-size="19">data      9.0</text>
  <text x="28" y="190" font-size="19">op         *</text>
  <text x="28" y="218" font-size="19">parents  (error, error)</text>
  <path class="ink hl" d="M26 225 Q130 231 238 224"/>
  <text x="14" y="256" font-size="16" class="soft">the last line is the whole trick</text>
</svg>
</figure>

A `Value` is a small object with a number and a note about where the number came from:

- `data`: the number itself.
- `op`: the operation that made it, such as `"*"`.
- `parents`: the Values that went into the operation, in order.

`a + b` on two Values does the sum and returns a **new** Value that points at `a` and `b`. Nothing else is stored, and there is no central log.

You use a structure like this every day. A git commit points at its parents, and `git log` finds the full history from one commit by following those pointers. `loss` is the newest commit. The four numbers you typed, `w`, `x`, `b` and `t`, are the first ones, with no parents.

The comparison has a limit. A commit never changes after it is made. Nothing stops you from changing the `data` of a `Value` later, and Break it shows what that does.

Some words you will meet. A Value with no parents is a [[leaf|leaf-value]]. All the Values and the pointers between them are the [[computation graph|computation-graph]]. "Graph" here means dots joined by arrows, not a chart. Running the formula from the leaves to the result is the **forward pass**.

<predict-q id="p-count" kind="number" answer="4">

`y = a * b + a` with Values `a` and `b`. How many Values exist afterwards, counting `a`, `b` and `y`?

<div slot="reveal">

**4:** `a`, `b`, the product `a * b`, and `y`. The product has no name in your code, but it exists, because `y` points at it. `a` is one Value that is used twice, so it counts once.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="y equals a times b plus a. Arrows go from a and b to an unnamed product, and from the product and from a to y. a has two arrows out of it.">
  <text x="16" y="44" font-size="22">a</text>
  <text x="16" y="138" font-size="22">b</text>
  <text x="164" y="98" font-size="22">a * b</text>
  <text x="346" y="70" font-size="22">y</text>
  <path class="ink" d="M36 46 L152 84 M142 74 L154 85 L139 88"/>
  <path class="ink" d="M36 132 L152 98 M139 94 L154 97 L143 108"/>
  <path class="ink" d="M224 88 L334 68 M322 62 L336 67 L325 77"/>
  <path class="ink hl" d="M36 36 C130 10 250 18 334 56 M326 44 L336 57 L320 57"/>
  <text x="16" y="168" font-size="16" class="soft">a is used twice, so two arrows leave it. it is still one Value.</text>
</svg>
</figure>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

### Step 1: a result that points at its parents

`__add__` is written for you. Write the other two the same way.

<py-cell id="s1-value" title="Step 1 · record the parents">
<script type="text/x-python" data-part="starter">
class Value:
    def __init__(self, data, parents=(), op="", name=""):
        self.data = data                  # the number
        self.parents = tuple(parents)     # the Values it was made from, in order
        self.op = op                      # which operation made it
        self.name = name                  # only for reading

    def __add__(self, other):
        return Value(self.data + other.data, (self, other), "+")

    def __sub__(self, other):
        return ____

    def __mul__(self, other):
        return ____

w, x, b, t = Value(2.0, name="w"), Value(3.0, name="x"), Value(1.0, name="b"), Value(10.0, name="t")
error = w * x + b - t
loss = error * error
print("loss:", loss.data, "made by", loss.op)
print("its parents hold:", [p.data for p in loss.parents])
</script>
<script type="text/x-python" data-part="solution">
class Value:
    def __init__(self, data, parents=(), op="", name=""):
        self.data = data                  # the number
        self.parents = tuple(parents)     # the Values it was made from, in order
        self.op = op                      # which operation made it
        self.name = name                  # only for reading

    def __add__(self, other):
        return Value(self.data + other.data, (self, other), "+")

    def __sub__(self, other):
        return Value(self.data - other.data, (self, other), "-")

    def __mul__(self, other):
        return Value(self.data * other.data, (self, other), "*")

w, x, b, t = Value(2.0, name="w"), Value(3.0, name="x"), Value(1.0, name="b"), Value(10.0, name="t")
error = w * x + b - t
loss = error * error
print("loss:", loss.data, "made by", loss.op)
print("its parents hold:", [p.data for p in loss.parents])
</script>
<script type="text/x-python" data-part="check">
_a, _b = Value(5.0), Value(2.0)
for _r, _sign, _want in [(_a - _b, "-", 3.0), (_a * _b, "*", 10.0)]:
    assert isinstance(_r, Value), f"a {_sign} b must return a new Value, not {_r!r}. A plain number has no room for the parents."
    assert _r.data == _want, f"5 {_sign} 2 should hold {_want}. Yours holds {_r.data!r}. Work with the numbers: self.data {_sign} other.data."
    assert len(_r.parents) == 2, f"a {_sign} b should have two parents. Yours has {len(_r.parents)}. Pass (self, other) as the second argument."
    assert all(isinstance(p, Value) for p in _r.parents), "The parents must be the Value objects, not their numbers. Pass (self, other), not (self.data, other.data)."
    assert _r.parents[0] is _a and _r.parents[1] is _b, f"The parents of a {_sign} b should be a, then b. Yours are in another order. For a minus sign the order decides the answer."
    assert _r.op == _sign, f"The op of a {_sign} b should be {_sign!r}. Yours is {_r.op!r}. It is the third argument."
assert _a.data == 5.0 and _a.parents == (), "The operation changed its input. Return a new Value and leave self as it was."
</script>
<div data-hint>Copy the line in <code>__add__</code>. Two things change in it: the sign between the numbers, and the sign in quotes. <code>unsupported operand type(s) … 'float' and 'Value'</code> means that a method returned a plain number. Wrap it in <code>Value(…)</code>.</div>
<div data-hint><code>Value(self.data - other.data, (self, other), "-")</code>, and the same with <code>*</code>.</div>
</py-cell>

`w * x + b - t` made three new Values. Only the last has a name in your code. The other two are kept alive by the pointer to them.

### Step 2: let it meet plain numbers

`a + 1` fails now, because `1` has no `.data`. And `1 + a` fails for another reason: Python asks the number first, and a number does not know your class. Python then tries a second method on the right-hand side, `__radd__` ("add, from the right"). There is one for each sign.

<py-cell id="s2-numbers" title="Step 2 · numbers on either side">
<script type="text/x-python" data-part="starter">
def lift(other):
    # A Value stays the same object. A plain number becomes a Value with no parents.
    return other if isinstance(other, Value) else ____

class Value:
    def __init__(self, data, parents=(), op="", name=""):
        self.data, self.parents, self.op, self.name = data, tuple(parents), op, name

    def __add__(self, other):
        other = lift(other)
        return Value(self.data + other.data, (self, other), "+")

    def __sub__(self, other):
        other = lift(other)
        return Value(self.data - other.data, (self, other), "-")

    def __mul__(self, other):
        other = lift(other)
        return Value(self.data * other.data, (self, other), "*")

    def __radd__(self, other):            # 1 + a: self is a, other is 1
        return lift(other) + self

    def __rmul__(self, other):            # 2 * a
        return lift(other) * self

    def __rsub__(self, other):            # 10 - a
        return ____

a = Value(3.0, name="a")
print((a + 1).data, (1 + a).data, (2 * a).data)
print("10 - a =", (10 - a).data)
</script>
<script type="text/x-python" data-part="solution">
def lift(other):
    # A Value stays the same object. A plain number becomes a Value with no parents.
    return other if isinstance(other, Value) else Value(other)

class Value:
    def __init__(self, data, parents=(), op="", name=""):
        self.data, self.parents, self.op, self.name = data, tuple(parents), op, name

    def __add__(self, other):
        other = lift(other)
        return Value(self.data + other.data, (self, other), "+")

    def __sub__(self, other):
        other = lift(other)
        return Value(self.data - other.data, (self, other), "-")

    def __mul__(self, other):
        other = lift(other)
        return Value(self.data * other.data, (self, other), "*")

    def __radd__(self, other):            # 1 + a: self is a, other is 1
        return lift(other) + self

    def __rmul__(self, other):            # 2 * a
        return lift(other) * self

    def __rsub__(self, other):            # 10 - a
        return lift(other) - self

a = Value(3.0, name="a")
print((a + 1).data, (1 + a).data, (2 * a).data)
print("10 - a =", (10 - a).data)
</script>
<script type="text/x-python" data-part="check">
_a = Value(3.0)
assert isinstance(lift(1), Value), f"lift(1) should be a Value that holds 1. Yours returned {lift(1)!r}."
assert lift(1).data == 1, f"lift(1) should hold 1. Yours holds {lift(1).data!r}."
assert lift(_a) is _a, "lift of a Value must return the same object. A copy would cut the link to its history."
_r = 10 - _a
assert isinstance(_r, Value), f"10 - a should be a Value. Yours returned {_r!r}."
assert _r.data == 7.0, f"10 - 3 is 7. Yours gave {_r.data}. In __rsub__, self is the number on the RIGHT, so the sum is lift(other) - self."
assert _r.op == "-" and _r.parents[1] is _a and _r.parents[0].data == 10, "10 - a should remember 10 first and a second, joined by '-'. Let the class do it: lift(other) - self."
assert (1 + _a).data == 4.0 and (2 * _a).data == 6.0 and (_a + 1).data == 4.0, "Keep the other methods as they were."
</script>
<div data-hint>A plain number becomes a leaf: <code>Value(other)</code>. <code>has no attribute 'data'</code> means that a plain number was not lifted. A <code>RecursionError</code> means that a Value was wrapped in another Value: keep the test in <code>lift</code>.</div>
<div data-hint>In <code>10 - a</code>, <code>other</code> is 10 and <code>self</code> is <code>a</code>. Turn 10 into a Value first, then subtract in the order you read it.</div>
</py-cell>

### Step 3: read the record as a formula

Now use the record. `formula` turns any Value back into text. A leaf gives its name, or its number when it has no name. Every other Value asks its two parents for their text and puts its sign between them.

<py-cell id="s3-formula" title="Step 3 · walk back, get the formula" needs="s2-numbers">
<script type="text/x-python" data-part="starter">
def formula(v):
    if not v.parents:                     # a leaf: nothing before it
        return v.name or str(v.data)
    left, right = v.parents
    return f"({____} {v.op} {____})"

w, x, b, t = Value(2.0, name="w"), Value(3.0, name="x"), Value(1.0, name="b"), Value(10.0, name="t")
error = w * x + b - t
loss = error * error

print("error =", formula(error))
print("loss  =", formula(loss))
</script>
<script type="text/x-python" data-part="solution">
def formula(v):
    if not v.parents:                     # a leaf: nothing before it
        return v.name or str(v.data)
    left, right = v.parents
    return f"({formula(left)} {v.op} {formula(right)})"

w, x, b, t = Value(2.0, name="w"), Value(3.0, name="x"), Value(1.0, name="b"), Value(10.0, name="t")
error = w * x + b - t
loss = error * error

print("error =", formula(error))
print("loss  =", formula(loss))
</script>
<script type="text/x-python" data-part="check">
_p, _q = Value(4.0, name="p"), Value(5.0, name="q")
_got = formula(_p - _q)
assert "object at" not in _got, f"Your text shows the objects themselves: {_got}. Ask each parent for its own text: formula(left) and formula(right)."
assert _got != "(q - p)", "The two sides are swapped. The left parent comes first."
assert _got == "(p - q)", f"p - q should read back as (p - q). Yours reads {_got}. Use formula(left) and formula(right), so that a leaf gives its name."
_got = formula(_p * _q + 1)
assert _got == "((p * q) + 1)", f"p * q + 1 should read back as ((p * q) + 1). Yours reads {_got}. A parent can have parents of its own, so formula must call itself on both sides. left.name stops after one level."
</script>
<div data-hint>Each side is the text of one parent. You already have a function that turns a Value into text: this one.</div>
<div data-hint><code>formula(left)</code> in the first gap and <code>formula(right)</code> in the second. The function stops by itself, because leaves have no parents.</div>
</py-cell>

The function received one object. It printed the whole calculation, including `w` and `x`, which are three and four steps away.

### Step 4: run the record again, with one number changed

The same walk can return a number instead of text. `replay` recomputes a Value from its record. If you pass `{w: 2.001}`, it uses 2.001 wherever it meets `w`. That is a nudge, and a nudge gives a slope.

<catch-up id="slope-by-nudging">

In this lesson: the output is `loss`, and the input to nudge is any Value behind it. A slope of -18 for `w` means that raising `w` lowers the loss, 18 times as fast.

</catch-up>

<py-cell id="s4-replay" title="Step 4 · walk back, get a slope" needs="s3-formula">
<script type="text/x-python" data-part="starter">
OPS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b}

def replay(v, changed):
    if v in changed:                      # someone wants another number here
        return ____
    if not v.parents:
        return v.data
    left, right = v.parents
    return OPS[v.op](____, ____)

def slope(out, v, h=0.001):               # nudge v up and down, compare the two outputs
    return (replay(out, {v: v.data + h}) - replay(out, {v: v.data - h})) / (2 * h)

print("nothing changed:", replay(loss, {}))
print("with w = 3:     ", replay(loss, {w: 3.0}))
for v in [w, x, b, t]:
    print("slope for", v.name, "=", round(slope(loss, v), 4))
</script>
<script type="text/x-python" data-part="solution">
OPS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b}

def replay(v, changed):
    if v in changed:                      # someone wants another number here
        return changed[v]
    if not v.parents:
        return v.data
    left, right = v.parents
    return OPS[v.op](replay(left, changed), replay(right, changed))

def slope(out, v, h=0.001):               # nudge v up and down, compare the two outputs
    return (replay(out, {v: v.data + h}) - replay(out, {v: v.data - h})) / (2 * h)

print("nothing changed:", replay(loss, {}))
print("with w = 3:     ", replay(loss, {w: 3.0}))
for v in [w, x, b, t]:
    print("slope for", v.name, "=", round(slope(loss, v), 4))
</script>
<script type="text/x-python" data-part="check">
_w, _x = Value(2.0), Value(3.0)
_y = _w * _x - 1
assert replay(_y, {}) == 5.0, f"With nothing changed, 2 * 3 - 1 should replay to 5. Yours gave {replay(_y, {})!r}."
_got = replay(_y, {_w: 10.0})
assert _got != 5.0, "Changing w made no difference. Either the first gap returns v.data (it should be changed[v]), or the last line uses left.data and right.data, which are the old numbers. Call replay on both parents."
assert _got == 29.0, f"With w = 10, 10 * 3 - 1 is 29. Yours gave {_got!r}. The first gap is changed[v], and the last line calls replay(left, changed) and replay(right, changed)."
_z = 1 - _w * _x
assert replay(_z, {_w: 10.0}) == -29.0, f"For 1 - w * 3 with w = 10 the answer is -29. Yours gave {replay(_z, {_w: 10.0})!r}. Here w sits behind the RIGHT parent. Call replay on both parents, not only on the left one."
assert _w.data == 2.0 and _y.data == 5.0, "replay must not modify anything. It should only return a number."
assert abs(slope(_y, _w) - 3.0) < 1e-6, f"The slope of w * 3 - 1 for w is 3. Yours gave {slope(_y, _w)}. Pass `changed` on in both calls."
</script>
<div data-hint><code>changed</code> is a dictionary from Value to number. The number to use is <code>changed[v]</code>.</div>
<div data-hint>The last line needs the two numbers of the parents, recomputed: <code>replay(left, changed)</code> and <code>replay(right, changed)</code>. With <code>left.data</code> you would get the old number.</div>
</py-cell>

The slopes are -18, -12, -6 and 6. Check one by hand. With `w = 3` the prediction is 3 × 3 + 1 = 10, which is exactly the target, so the loss is 0. Raising `w` lowers the loss, as -18 says.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="One record, two walks. As text it gives the formula. As a number with one leaf nudged it gives a slope.">
  <text x="12" y="80" font-size="21">loss</text>
  <path class="ink" d="M60 66 L128 38 M115 36 L130 37 L121 49"/>
  <path class="ink" d="M60 82 L128 110 M121 99 L130 111 L115 113"/>
  <text x="142" y="42" font-size="18">as text: the formula</text>
  <text x="142" y="118" font-size="18">as a number, one leaf nudged: a slope</text>
  <path class="ink hl" d="M140 126 Q280 132 424 125"/>
</svg>
</figure>

Each slope costs two replays of the whole record. For four numbers that is nothing. A model has millions, and the next lesson gets all of them from one walk.

## Break it

<break-it id="b1">

**Experiment 1: change a leaf after the fact.** The loss is 9.0. You set `w.data = 3.0`, the value that makes the prediction perfect. You do nothing else.

<predict-q id="b1-p" kind="number" answer="9">

What does `loss.data` say now?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a stale result" uses="value_record">
<script type="text/x-python" data-part="starter">
m = tiny_model()                 # the same w, x, b, t and every step, by name
w, loss = m["w"], m["loss"]
print("before:", loss.data)

w.data = 3.0
print("after: ", loss.data, "  pred still says", m["pred"].data)
print("replayed from the record:", replay(loss, {}))

w.data = 2.0
print("w back to 2:", replay(loss, {}))
</script>
</py-cell>

<div slot="why">

**Still 9.0.** The multiplication ran once, when the line ran, and its result was stored. A `Value` is not a spreadsheet cell. In a spreadsheet, changing one cell recalculates everything that depends on it. Here nobody told `loss`.

The record itself is fine: replaying it gives 0.0. So after the leaf changed, the graph holds two truths, old numbers in the middle and a new one at the start.

This is why a training loop runs the formula again after each change to the weights, and gets a new graph each time. PyTorch's notes say the same: "the graph is recreated from scratch at every iteration".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: keep the parents in a set.** A set looks natural: parents are a collection, and duplicates seem useless. We replace the tuple of `loss = error * error` with a set.

<predict-q id="b2-p" kind="number" answer="1">

How many parents does `loss` remember now?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a set of parents" uses="value_record">
<script type="text/x-python" data-part="starter">
m = tiny_model()
loss = m["loss"]
print("tuple:", len(loss.parents), "parents, replayed:", replay(loss, {}))

loss.parents = set(loss.parents)
print("set:  ", len(loss.parents), "parent")
try:
    print(replay(loss, {}))
except ValueError as e:
    print("replay fails:", e)
</script>
</py-cell>

<div slot="why">

**1.** Both parents are the same object, and a set keeps one copy. The record now says "`loss` is `*` of one thing", which is not a multiplication. Our `replay` fails loudly when it unpacks two parents.

The quiet version is worse. A walk that loops over the parents would run without an error and count `error` once instead of twice. The next lesson shows what that costs: half of every slope.

A set also loses the order, and `a - b` is not `b - a`.

micrograd does store its parents in a set, and it is still correct. It uses the set only to find its way around the graph. The arithmetic of each step is kept separately, in a small function that holds both inputs. Go deeper compares the designs.

</div>
</break-it>

## In real models

What we expect to last:

- **Every deep learning library keeps a record like this while it computes**, or works it out from your code in advance. PyTorch keeps it while it runs. Its notes call it "a graph recording all of the operations that created the data as you execute operations", a graph "whose leaves are the input tensors and roots are the output tensors". A [[tensor]] is an array of numbers with a shape.
- **The unit is bigger.** Your engine makes one record for each `+` and `*`. PyTorch makes one for each operation on whole arrays, so multiplying two large grids of numbers is one entry.
- **The record is the reason training needs more memory than use.** The steps in between have to stay in memory until the walk back is done. When you only want an answer, you switch the record off.

<right-now checked="2026-12-26">

**The same parts in PyTorch 2.16**, from its documentation. We did not run PyTorch. <claim-tag kind="documented"></claim-tag>

| Yours | PyTorch |
|---|---|
| `Value(2.0)` | a tensor created with `requires_grad=True` |
| `v.op` and `v.parents` | `v.grad_fn`, which PyTorch calls "an entry point into this graph" |
| a Value with no parents | a leaf tensor |
| `v.data`, to leave the record behind | `v.detach()`, or `float(v)` for one number |
| no way to switch it off yet | `with torch.no_grad():`, which "will reduce memory consumption" for work that would otherwise be recorded |

Sources: [Autograd mechanics](https://docs.pytorch.org/docs/2.16/notes/autograd.html) · [Automatic differentiation tutorial](https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html) · [no_grad](https://docs.pytorch.org/docs/2.16/generated/torch.no_grad.html)

</right-now>

**What to do with this as an engineer**

1. When a service that only answers questions uses more memory than the weights explain, check that recording is off.
2. When you log a loss, store a plain number. An object that carries its history keeps that history in memory. Go deeper measures it.
3. When a result looks impossible after someone edited a value, ask whether the forward pass ran again.

## Go deeper

### It is a graph, not a tree

`formula(loss)` printed `((w * x) + b) - t` twice, because `loss` has the same parent twice and the walk visits it each time. `replay` repeats the work in the same way. For this small example the walk makes 15 visits to reach 8 Values. Nobody would notice.

Now double a number 20 times with `v = v + v`. There are 21 Values. The walk visits both parents of each, both parents of those, and so on: 2,097,151 visits. Each extra doubling doubles the time. A real network shares values all the time: every weight is used for every example.

The cure is one you know from crawling links or walking a dependency tree. Keep a set of what you have already seen.

<py-cell id="d1-seen" title="Exercise · visit each Value once" uses="value_record">
<script type="text/x-python" data-part="starter">
def everything_behind(v, seen=None):
    """The set of all Values in the record of v, v included."""
    if seen is None:
        seen = set()
    if ____:                              # we have been here before
        return seen
    ____                                  # remember that we were here
    for parent in v.parents:
        everything_behind(parent, seen)
    return seen

m = tiny_model()
print("behind loss:", len(everything_behind(m["loss"])))

v = Value(1.0)
for _ in range(20):
    v = v + v
print("20 doublings:", v.data, "from", len(everything_behind(v)), "Values")
</script>
<script type="text/x-python" data-part="solution">
def everything_behind(v, seen=None):
    """The set of all Values in the record of v, v included."""
    if seen is None:
        seen = set()
    if v in seen:                         # we have been here before
        return seen
    seen.add(v)                           # remember that we were here
    for parent in v.parents:
        everything_behind(parent, seen)
    return seen

m = tiny_model()
print("behind loss:", len(everything_behind(m["loss"])))

v = Value(1.0)
for _ in range(20):
    v = v + v
print("20 doublings:", v.data, "from", len(everything_behind(v)), "Values")
</script>
<script type="text/x-python" data-part="check">
class _Counting(Value):
    looks = 0
    @property
    def parents(self):
        _Counting.looks += 1
        if _Counting.looks > 500:
            raise AssertionError("Your walk visits the same Values again and again. Return early when v is already in seen, and add v to seen before you go to its parents.")
        return self._parents
    @parents.setter
    def parents(self, value):
        self._parents = value
_v = _Counting(1.0)
for _ in range(12):
    _v = _Counting(_v.data * 2, (_v, _v), "+")
_got = everything_behind(_v)
assert isinstance(_got, set), f"everything_behind should return the set `seen`. Yours returned {type(_got).__name__}."
assert len(_got) == 13, f"12 doublings leave 13 Values. Yours found {len(_got)}. Is v itself added to seen?"
_a, _b = Value(1.0), Value(1.0)
assert len(everything_behind(_a * _b)) == 3, "Two different Values that hold the same number are two Values. Put v in the set, not v.data."
assert everything_behind(_a) == {_a}, "A leaf has only itself behind it. Did a set from an earlier call leak in? Keep the first two lines as they were."
</script>
<div data-hint>The first gap is a question about the set: is <code>v</code> in it?</div>
<div data-hint><code>if v in seen:</code>, and then <code>seen.add(v)</code> before the loop. A <code>Value</code> can go into a set because Python compares objects of our class by identity.</div>
</py-cell>

Twenty-one visits instead of two million. The next lesson uses this same guard and adds one line, which gives an order.

A side note on that last hint. If you ever give `Value` an `__eq__` method, so that `Value(1.0) == Value(1.0)` is true, Python removes the default hash and sets stop working for it. micrograd does not define `__eq__` either.

### The record is of what ran

The graph has no `if` and no `for` in it. It holds the operations that happened in this run, after every decision was taken.

<py-cell id="d-branch" title="Run it · two runs, two records" uses="value_record">
<script type="text/x-python" data-part="starter">
def f(x, n):
    y = x
    for _ in range(n):               # a loop
        y = y * x
    if y.data > 50:                  # a decision, on the plain number
        y = y - 50
    return y

print(formula(f(Value(3.0, name="x"), 2)))
print(formula(f(Value(3.0, name="x"), 3)))
</script>
</py-cell>

The first run gives `((x * x) * x)`. The second gives `((((x * x) * x) * x) - 50)`, one multiplication longer and with the subtraction, because 81 is more than 50. This is a real strength: you write normal Python, debug it with `print`, and each run gets the right record. PyTorch's notes put it in one line: "what you run is what you differentiate". To differentiate is to find the slopes.

The limit follows from it. The record cannot tell you about the branch that was not taken. At exactly the point where the decision flips, a slope read from the record describes one side only.

The other design is to read the program first, build a graph with all branches in it, optimise that, and then run it. A compiler can then merge steps and plan memory, and your debugger sees less.

### The record keeps memory alive

Python frees an object when nothing points at it. Every Value points at its parents, so holding one result holds everything behind it.

The usual way to meet this is a running total. You add up the loss over many examples to print an average, and the total is a Value. PyTorch's FAQ lists it first among the causes of growing memory: "Don't accumulate history across your training loop."

<py-cell id="d2-total" title="Exercise · a total without a history" uses="value_record">
<script type="text/x-python" data-part="starter">
def total_with_history(examples, w, b):
    total = 0.0
    for x, target in examples:
        error = w * x + b - target
        total = total + error * error
    return total

def total_plain(examples, w, b):
    """The same total, as a plain number that keeps nothing alive."""
    total = 0.0
    for x, target in examples:
        error = w * x + b - target
        total = total + ____
    return total

examples = [(float(i), 2.0 * i) for i in range(100)]
w, b = Value(2.0, name="w"), Value(1.0, name="b")
kept = total_with_history(examples, w, b)
plain = total_plain(examples, w, b)
print("same total:", kept.data, plain)
print("Values kept alive by the first:", len(everything_behind(kept)))
print("type of the second:", type(plain).__name__)
</script>
<script type="text/x-python" data-part="solution">
def total_with_history(examples, w, b):
    total = 0.0
    for x, target in examples:
        error = w * x + b - target
        total = total + error * error
    return total

def total_plain(examples, w, b):
    """The same total, as a plain number that keeps nothing alive."""
    total = 0.0
    for x, target in examples:
        error = w * x + b - target
        total = total + (error * error).data
    return total

examples = [(float(i), 2.0 * i) for i in range(100)]
w, b = Value(2.0, name="w"), Value(1.0, name="b")
kept = total_with_history(examples, w, b)
plain = total_plain(examples, w, b)
print("same total:", kept.data, plain)
print("Values kept alive by the first:", len(everything_behind(kept)))
print("type of the second:", type(plain).__name__)
</script>
<script type="text/x-python" data-part="check">
_w, _b = Value(1.0), Value(0.0)
_got = total_plain([(3.0, 1.0), (5.0, 2.0)], _w, _b)
assert not isinstance(_got, Value), "The total is still a Value, so it still holds every step of every example. Add the number inside the loss: (error * error).data."
assert _got != 5.0, "You added the errors, not their squares. The loss is error * error."
assert _got == 13.0, f"For errors 2 and 3 the total of the squares is 4 + 9 = 13. Yours gave {_got!r}."
</script>
<div data-hint>The loss is still <code>error * error</code>. You want the number it holds.</div>
<div data-hint><code>(error * error).data</code>. The brackets matter: without them, <code>.data</code> would belong to the second <code>error</code> only.</div>
</py-cell>

One hundred examples keep 703 Values alive: 7 for each example, plus `w`, `b` and the first `0.0`. The total printed is the same. On a real model each of those is an array that can be megabytes, and the loop runs for days. The process dies hours later, far from the line that caused it.

### Three ways to store a step

| Design | What each result keeps | Good | Price |
|---|---|---|---|
| Sign and parents (this lesson) | `"*"` and `(a, b)` | You can print it and replay it | Each walk needs a table of what the signs mean |
| A small function (micrograd) | a function that knows how to send slopes to its inputs | A new operation lives in one place | You cannot print a function or save it to a file |
| The slopes as numbers (next lesson, and Karpathy's later [microgpt](https://karpathy.github.io/2026/02/12/microgpt/)) | one number for each parent | The walk back is two lines, the same for every operation | Slopes are computed even when nobody asks for them |

### Common bugs

| Symptom | Likely cause | How to check |
|---|---|---|
| `'float' object has no attribute 'data'` | A plain number met a method that does not lift it | Print `type(other)` at the top of the method |
| `unsupported operand type(s) for -: 'int' and 'Value'` | `10 - a` with no `__rsub__` | Try each sign with the number on the left |
| `10 - a` has the wrong sign | `__rsub__` returns `self - other` | Test with two different numbers. With `a - a` you see nothing |
| A result does not change after an edit | The forward pass was not run again | Replay and compare with `.data` |
| Part of the history is missing | Someone passed `.data` on, or built `Value(v.data)` | Compare `everything_behind` with what you expect |
| Memory grows with each step | A list or a total holds Values | Store `.data` |

### Harder exercises

1. Write `to_dot(v)`, which returns text in the Graphviz language, one line per arrow: `"pred" -> "error"`. Unnamed Values need a made-up name. Visit each Value once.
2. `replay` visits shared Values many times. Give it a dictionary of answers it has already computed, so that 20 doublings take 21 steps. When must you throw that dictionary away?
3. Give `Value` a class-level switch `recording = True`. When it is off, operations return Values with no parents. Then write a `with no_record():` block that switches it off and always switches it back on, even after an exception.
4. Add division as its own sign. Which places in this lesson's code did you have to touch? Compare with the table of designs.

### Interview questions

**What is a computation graph, and why does a training framework need one?**
A record of the operations that produced a result: each result points at its inputs. Training needs the slope of the loss for every weight, and the slopes are found by going from the loss back through the operations that made it. Without the record the program knows only the final number.

**What is the difference between recording while running and compiling the graph first?**
Recording follows ordinary control flow and is easy to debug, and the graph is new each time. A graph built first can be optimised as a whole, and must represent branches explicitly. The record of a run contains only the branch that was taken.

**GPU memory climbs slowly through an epoch, and then the job dies. Where do you look first?**
An epoch is one pass through the training data. Look for something that outlives a step and still carries history: a running loss, a list of outputs, a cached prediction. Convert to plain numbers or detach. The proof is that memory stops climbing, not that the job lasted longer.

**Why does the same model need more memory in training than in use?**
In training the intermediate results stay until the walk back has used them, and the slopes need room too. In use each intermediate result can be freed as soon as the next step has read it, if recording is off.

**You change a weight and print the loss, and it is the same. Is that a bug?**
Not in the engine. The loss was computed before the change. Run the forward pass again.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="data, op, parents">

What three things does a `Value` keep, and which of them does a plain number have?

<div slot="answer">

The number (`data`), the operation that made it (`op`) and the Values it was made from (`parents`). A plain number has only the first.

</div>
</recall-q>
<recall-q id="r2">

`loss = error * error`. Why must the parents be a tuple and not a set?

<div slot="answer">

Both parents are the same object, and a set would keep one. The record would lose a use of `error`. A set also loses the order, which matters for `a - b`.

</div>
</recall-q>
<recall-q id="r3">

You set `w.data` to a new number. What does `loss.data` show, and what do you have to do?

<div slot="answer">

The old loss. The operations ran once and stored their results. Run the forward pass again, which also makes a new record.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-micrograd,karpathy-micrograd-video,pytorch-autograd-mechanics,pytorch-faq"></res-list>
