---
id: 1-neural-networks/backprop-build-micrograd-2
title: Backpropagation 2: gradients flow back
build: `backward()`. It walks from the loss to every number behind it, in the right order, and leaves the slope of the loss on each one. You check every slope by nudging.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["slope-by-nudging", "python-classes-dunder"]
widget: backprop-build-micrograd-2
sources:
  - Karpathy, micrograd (engine.py, README and tests) | https://github.com/karpathy/micrograd | 2020-04-18, opened 2026-12-26
  - Karpathy, The spelled-out intro to neural networks and backpropagation (building micrograd) | https://www.youtube.com/watch?v=VMj-3S1tku0 | 2022-08-16
  - Karpathy, microgpt | https://karpathy.github.io/2026/02/12/microgpt/ | 2026-02-12
  - PyTorch tutorial, Automatic Differentiation with torch.autograd | https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html | opened 2026-12-26
  - PyTorch 2.16, Autograd mechanics | https://docs.pytorch.org/docs/2.16/notes/autograd.html | opened 2026-12-26
  - PyTorch 2.16, torch.Tensor.backward | https://docs.pytorch.org/docs/2.16/generated/torch.Tensor.backward.html | opened 2026-12-26
  - PyTorch 2.16, gradcheck | https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html | opened 2026-12-26
---

In the [last lesson](#/l/1-neural-networks/backprop-build-micrograd-1) you built `Value`, a number that remembers what it was made from. You could already get a slope from it, by running the whole calculation twice for each number. For a model with a million numbers that is two million runs, for one small step of training.

[[Backpropagation|backpropagation]] gets all the slopes from one walk, from the loss back to the start. The walk needs three things: a small slope at each operation, a rule for adding slopes up, and the right order. You build each of them, and nudging tells you whether they are right.

The idea and the names `Value` and `backward` come from Andrej Karpathy's [micrograd](https://github.com/karpathy/micrograd). The code here is written for this course.

### What runs on this page

- **Your engine and a nudging check**, in plain Python. Nothing is trained yet: [gradient descent](#/l/1-neural-networks/gradient-descent) uses these slopes to change the numbers.
- **PyTorch does not run in the browser.** What this page says about it comes from its documentation, and we did not run it.
- **We did run micrograd's own `engine.py`** in a terminal, on 26 December 2026, to compare. Where that matters, the text says so.

## Predict

The small model again: `w = 2`, `x = 3`, `b = 1`, and the right answer is 10. The prediction is 7, the error is -3 and the loss is 9.

Nudging has already told us one slope: when `error` moves by a little, `loss` moves -6 times as far.

<predict-q id="p-chain" kind="number" answer="-18">

`error` is `w * 3 + 1 - 10`. When `w` moves by 0.001, how many times as far does `loss` move? Give the slope of `loss` for `w`, with its sign.

<div slot="reveal">

**-18.** Moving `w` by 0.001 moves `error` by 0.003, because `w` is multiplied by 3. Moving `error` by 0.003 moves `loss` by -6 × 0.003 = -0.018. That is -18 times the 0.001 you started with.

You multiplied two slopes, 3 and -6. This is the **chain rule**, and [derivatives by nudging](#/l/1-neural-networks/derivatives-by-nudging) builds it. Everything in this lesson is that one multiplication, done many times in a good order.

</div>
</predict-q>

## Play

Each Value now has one more field, `grad`. It will hold the slope of the final output for that Value. Three things to try:

1. Press **Next Value** until it finishes. At each turn, one Value sends something to its parents. The last column then compares with nudging.
2. Choose **overwrite** and run to the end. Which slopes are wrong, and by what factor?
3. Go back to **add it**. Choose the program **A value used at two depths** and the order **level by level from the output**. `h` is right. Is `x`?

<value-backward id="walk"></value-backward>

The player draws the same walk, with your settings. It asks you questions on the way.

<flow-player flow="value-gradients-back" input-from="#walk" title="The slope of the loss, sent back one Value at a time"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="wx equals w times x, with w 2 and x 3. The grad of wx is minus 6. It sends 3 times minus 6, minus 18, to w, and 2 times minus 6, minus 12, to x.">
  <text x="14" y="30" font-size="20">wx = w * x</text>
  <text x="180" y="92" font-size="20">wx</text>
  <text x="166" y="116" font-size="17">grad -6</text>
  <text x="14" y="76" font-size="20">w = 2</text>
  <text x="14" y="138" font-size="20">x = 3</text>
  <path class="ink hl" d="M160 84 L80 70 M92 65 L78 70 L90 79"/>
  <path class="ink hl" d="M160 108 L80 130 M89 121 L78 131 L93 133"/>
  <text x="14" y="184" font-size="18">to w:  3 × -6 = -18</text>
  <text x="14" y="212" font-size="18">to x:  2 × -6 = -12</text>
  <text x="14" y="242" font-size="16" class="soft">each gets the OTHER number</text>
  <text x="14" y="262" font-size="16" class="soft">times what arrived</text>
</svg>
</figure>

**One operation.** An operation knows its own small slopes and nothing else. We call them [[local slopes|local-slope]]: how fast the result moves when one input moves.

| Operation | Local slope for `a` | Local slope for `b` | Why |
|---|---|---|---|
| `a + b` | 1 | 1 | Move either one by 0.1, and the sum moves by 0.1 |
| `a - b` | 1 | -1 | More `b` means less result |
| `a * b` | `b` | `a` | With `b = 3`, each step of `a` counts three times |

**One turn.** A Value that knows its own `grad` sends each parent `local slope × grad`. That is the chain rule in one line of code. The first `grad` is free: when the loss moves by 1, the loss moves by 1, so `loss.grad = 1`.

**Two uses.** When a Value was used twice, moving it moves the result along both roads. So what arrives is **added**.

<predict-q id="p-add" kind="number" answer="-6">

`loss = error * error` with `error = -3`. `loss.grad` is 1. What is `error.grad` after `loss` has sent to both of its parents?

<div slot="reveal">

**-6.** The local slope for each side is the other side, -3. So `loss` sends -3 × 1 twice, and `error` adds them up. It matches the -6 that nudging gave. (Read `error * error` as `a * b` where both happen to be the same object.)

</div>
</predict-q>

**The order.** A Value must not take its turn while something is still on its way to it. It has to wait for everyone who used it. You know this rule from build systems and package managers: nothing is built before the things it depends on. Such an order is a [[topological order|topological-order]]. The forward pass lists parents before results, and the walk back reads that list from the end.

<figure class="hand-note">
<svg viewBox="0 0 460 188" role="img" aria-label="out equals h plus h times h. h receives 1 straight from out, and 12 through h times h. Only when both have arrived, 13, may h take its turn.">
  <text x="14" y="102" font-size="21">x</text>
  <text x="124" y="102" font-size="21">h</text>
  <text x="246" y="48" font-size="21">h * h</text>
  <text x="396" y="102" font-size="21">out</text>
  <path class="ink" d="M384 90 L304 50 M317 49 L302 49 L311 61"/>
  <path class="ink" d="M238 48 L146 88 M154 77 L144 89 L160 89"/>
  <path class="ink" d="M384 98 L146 98 M158 91 L144 98 L158 105"/>
  <path class="ink hl" d="M112 98 L36 98 M48 91 L34 98 L48 105"/>
  <text x="160" y="52" font-size="17">12</text>
  <text x="260" y="122" font-size="17">1</text>
  <text x="14" y="154" font-size="18">h waits for both: 1 + 12 = 13. then it sends.</text>
  <text x="14" y="178" font-size="16" class="soft">send after the 1 only, and x is wrong for good</text>
</svg>
</figure>

The slopes of one output for all of its inputs, taken together, are called the **gradient**. `w.grad` is one entry of it.

## Code along

Four steps. Each cell has gaps marked `____`.

Already loaded: `nudge(f, numbers)`, which measures the slope of `f` for each input by running it on plain numbers. Your class is not involved in it, so it is an independent check. `squared_error(w, x, b, t)` is the loss of the small model, as one function.

### Step 1: store the local slopes

The class is the one you built, with two new fields: `slopes`, one number per parent, and `grad`. To keep it short, we left out the methods for `2 * a` and `1 - a`, and `lift` from the last lesson, so in your class both sides of an operation must be Values. The ready-made engine in the cells after Step 4 has them: there, `x * 2` turns the 2 into a Value with no parents.

<py-cell id="s1-slopes" title="Step 1 · each operation knows its own slopes" uses="value_engine">
<script type="text/x-python" data-part="starter">
class Value:
    def __init__(self, data, parents=(), op="", slopes=(), name=""):
        self.data, self.parents, self.op, self.name = data, tuple(parents), op, name
        self.slopes = tuple(slopes)       # one local slope for each parent
        self.grad = 0.0                   # the slope of the final output. Filled in later

    def __add__(self, other):
        return Value(self.data + other.data, (self, other), "+", (1.0, 1.0))

    def __sub__(self, other):
        return Value(self.data - other.data, (self, other), "-", (1.0, ____))

    def __mul__(self, other):
        return Value(self.data * other.data, (self, other), "*", (____, ____))

a, b = Value(2.0), Value(3.0)
print("a - b stores", (a - b).slopes, " nudged:", [round(s, 4) for s in nudge(lambda a, b: a - b, [2.0, 3.0])])
print("a * b stores", (a * b).slopes, " nudged:", [round(s, 4) for s in nudge(lambda a, b: a * b, [2.0, 3.0])])
</script>
<script type="text/x-python" data-part="solution">
class Value:
    def __init__(self, data, parents=(), op="", slopes=(), name=""):
        self.data, self.parents, self.op, self.name = data, tuple(parents), op, name
        self.slopes = tuple(slopes)       # one local slope for each parent
        self.grad = 0.0                   # the slope of the final output. Filled in later

    def __add__(self, other):
        return Value(self.data + other.data, (self, other), "+", (1.0, 1.0))

    def __sub__(self, other):
        return Value(self.data - other.data, (self, other), "-", (1.0, -1.0))

    def __mul__(self, other):
        return Value(self.data * other.data, (self, other), "*", (other.data, self.data))

a, b = Value(2.0), Value(3.0)
print("a - b stores", (a - b).slopes, " nudged:", [round(s, 4) for s in nudge(lambda a, b: a - b, [2.0, 3.0])])
print("a * b stores", (a * b).slopes, " nudged:", [round(s, 4) for s in nudge(lambda a, b: a * b, [2.0, 3.0])])
</script>
<script type="text/x-python" data-part="check">
for _sign, _f in [("+", lambda p, q: p + q), ("-", lambda p, q: p - q), ("*", lambda p, q: p * q)]:
    _v = _f(Value(5.0), Value(-2.0))
    _want = nudge(_f, [5.0, -2.0])
    assert len(_v.slopes) == 2, f"a {_sign} b needs two local slopes, one for each parent. Yours has {len(_v.slopes)}."
    assert not any(isinstance(s, Value) for s in _v.slopes), "A slope should be a plain number: use other.data, not other."
    if _sign == "*":
        assert _v.slopes != (5.0, -2.0), "The two slopes of a * b are swapped. The slope for a is how much each step of a counts, and that is b."
    assert all(abs(s - n) < 1e-6 for s, n in zip(_v.slopes, _want)), f"For 5 {_sign} (-2), nudging gives {[round(n, 4) for n in _want]}. You stored {_v.slopes}. Move one input by 0.1 in your head: how far does the result go?"
</script>
<div data-hint>Subtraction: when <code>b</code> grows by 0.1, <code>a - b</code> shrinks by 0.1.</div>
<div data-hint>Multiplication: the slope for <code>self</code> is the other number, <code>other.data</code>, and the slope for <code>other</code> is <code>self.data</code>.</div>
</py-cell>

### Step 2: one Value takes its turn

`send_back(v)` gives each parent its share. Write what `parent.grad` becomes. Think of `loss`, whose two parents are the same object.

<py-cell id="s2-send" title="Step 2 · local slope times grad" uses="value_engine" needs="s1-slopes">
<script type="text/x-python" data-part="starter">
def send_back(v):
    for parent, slope in zip(v.parents, v.slopes):
        parent.grad = ____

w, x, b, t = Value(2.0), Value(3.0), Value(1.0), Value(10.0)
wx = w * x
pred = wx + b
error = pred - t
loss = error * error

loss.grad = 1.0
for v in [loss, error, pred, wx]:         # from the end to the start, by hand for now
    send_back(v)
print("error.grad", error.grad, "  w", w.grad, "  x", x.grad, "  b", b.grad, "  t", t.grad)
</script>
<script type="text/x-python" data-part="solution">
def send_back(v):
    for parent, slope in zip(v.parents, v.slopes):
        parent.grad = parent.grad + slope * v.grad

w, x, b, t = Value(2.0), Value(3.0), Value(1.0), Value(10.0)
wx = w * x
pred = wx + b
error = pred - t
loss = error * error

loss.grad = 1.0
for v in [loss, error, pred, wx]:         # from the end to the start, by hand for now
    send_back(v)
print("error.grad", error.grad, "  w", w.grad, "  x", x.grad, "  b", b.grad, "  t", t.grad)
</script>
<script type="text/x-python" data-part="check">
_p, _q = Value(4.0), Value(5.0)
_v = _p * _q
_v.grad = 10.0
send_back(_v)
assert _p.grad != 5.0, "You sent the local slope alone. Multiply it by v.grad, which says how much v itself matters to the final output."
assert (_p.grad, _q.grad) == (50.0, 40.0), f"4 * 5 with grad 10 should send 5 × 10 = 50 to the first parent and 4 × 10 = 40 to the second. Yours: {_p.grad} and {_q.grad}."
_e = Value(-3.0)
_l = _e * _e
_l.grad = 1.0
send_back(_l)
assert _e.grad != -3.0, "error is used twice in error * error, and only the last share was kept: -3 instead of -6. Add to what is already there: parent.grad + slope * v.grad."
assert _e.grad == -6.0, f"error * error with error = -3 should leave -6 on error. Yours left {_e.grad}."
</script>
<div data-hint>The share is <code>slope * v.grad</code>. What should happen to a share that arrived earlier?</div>
<div data-hint><code>parent.grad + slope * v.grad</code>. Python has a shorter form for the whole line: <code>parent.grad += slope * v.grad</code>.</div>
</py-cell>

-18, -12, -6 and 6: the same four slopes that nudging gave in the last lesson. This time they took one walk.

### Step 3: let the graph find the order

You wrote the list `[loss, error, pred, wx]` by hand. `in_order` finds it: visit all parents first, then add yourself. The set `seen` makes sure that a shared Value is listed once.

<py-cell id="s3-backward" title="Step 3 · backward()" uses="value_engine" needs="s2-send">
<script type="text/x-python" data-part="starter">
def in_order(out):
    order, seen = [], set()
    def visit(v):
        if v in seen:
            return
        seen.add(v)
        for parent in v.parents:
            ____                          # parents first
        ____                              # then v itself
    visit(out)
    return order

def backward(out):
    out.grad = ____                       # the slope of the output for itself
    for v in ____:                        # results before their parents
        send_back(v)

Value.backward = backward                 # now loss.backward() works

w, x, b, t = Value(2.0, name="w"), Value(3.0, name="x"), Value(1.0, name="b"), Value(10.0, name="t")
loss = squared_error(w, x, b, t)
loss.backward()
print([v.name or v.op for v in in_order(loss)])
print({v.name: v.grad for v in [w, x, b, t]})
</script>
<script type="text/x-python" data-part="solution">
def in_order(out):
    order, seen = [], set()
    def visit(v):
        if v in seen:
            return
        seen.add(v)
        for parent in v.parents:
            visit(parent)                 # parents first
        order.append(v)                   # then v itself
    visit(out)
    return order

def backward(out):
    out.grad = 1.0                        # the slope of the output for itself
    for v in reversed(in_order(out)):     # results before their parents
        send_back(v)

Value.backward = backward                 # now loss.backward() works

w, x, b, t = Value(2.0, name="w"), Value(3.0, name="x"), Value(1.0, name="b"), Value(10.0, name="t")
loss = squared_error(w, x, b, t)
loss.backward()
print([v.name or v.op for v in in_order(loss)])
print({v.name: v.grad for v in [w, x, b, t]})
</script>
<script type="text/x-python" data-part="check">
_x, _k = Value(3.0), Value(2.0)
_h = _x * _k
_sq = _h * _h
_out = _h + _sq
_order = in_order(_out)
assert isinstance(_order, list) and len(_order) == 5, f"h + h * h with h = x * k has five Values, each listed once. Your list has {len(_order)}. Append v once, after the loop over its parents."
_at = {id(v): i for i, v in enumerate(_order)}
assert all(_at[id(p)] < _at[id(v)] for v in _order for p in v.parents), "Some Value is listed before one of its parents. Append v after the loop, not before it."
backward(_out)
assert _out.grad == 1.0, f"The output should end with grad 1. Yours has {_out.grad}."
assert _x.grad != 0.0, "Nothing reached x. Is the list reversed? The output has to go first, and it is last in in_order."
assert _x.grad == 26.0 and _k.grad == 39.0, f"For h + h * h at x = 3, k = 2, nudging gives 26 for x and 39 for k. Yours: {_x.grad} and {_k.grad}."
</script>
<div data-hint>Inside the loop, the function calls itself: <code>visit(parent)</code>. After the loop, <code>order.append(v)</code>.</div>
<div data-hint><code>out.grad = 1.0</code>, and then walk the list from its end: <code>reversed(in_order(out))</code>.</div>
</py-cell>

That is a complete [[autograd]] engine: a program that finds gradients by itself. The rest is more operations.

### Step 4: a test you can trust

A wrong slope raises no exception. The model trains a bit worse, and nobody knows why. So test the engine against nudging, on any function, with a [[gradient check|gradient-check]].

<py-cell id="s4-check" title="Step 4 · compare with nudging" uses="value_engine" needs="s3-backward">
<script type="text/x-python" data-part="starter">
def worst_gap(f, numbers):
    """The largest difference between a grad and the nudged slope, over all inputs of f."""
    inputs = [Value(n) for n in numbers]
    ____                                  # run f on the Values, then walk back
    nudged = nudge(f, numbers)
    return max(____ for v, n in zip(inputs, nudged))

print(f"{worst_gap(squared_error, [2.0, 3.0, 1.0, 10.0]):.9f}")
print(f"{worst_gap(lambda x, k: x * k + x * k * x, [1.5, -0.5]):.9f}")
</script>
<script type="text/x-python" data-part="solution">
def worst_gap(f, numbers):
    """The largest difference between a grad and the nudged slope, over all inputs of f."""
    inputs = [Value(n) for n in numbers]
    f(*inputs).backward()                 # run f on the Values, then walk back
    nudged = nudge(f, numbers)
    return max(abs(v.grad - n) for v, n in zip(inputs, nudged))

print(f"{worst_gap(squared_error, [2.0, 3.0, 1.0, 10.0]):.9f}")
print(f"{worst_gap(lambda x, k: x * k + x * k * x, [1.5, -0.5]):.9f}")
</script>
<script type="text/x-python" data-part="check">
_got = worst_gap(squared_error, [2.0, 3.0, 1.0, 10.0])
assert _got < 1e-5, f"The engine is right here, so the gap should be close to 0. Yours is {_got}. Did you call .backward() on the result of f(*inputs)?"
_good = Value.__sub__
Value.__sub__ = lambda self, other: Value(self.data - other.data, (self, other), "-", (1.0, 1.0))     # a planted bug
try:
    _got = worst_gap(lambda p, q: p - q, [5.0, 2.0])
    _got2 = worst_gap(lambda p, q: (p - q) * (p - q), [2.0, 5.0])
finally:
    Value.__sub__ = _good
assert _got > 1 and _got2 > 1, f"We gave subtraction a wrong slope, and your check should report a gap of 2 and of 12. It reported {_got:.3g} and {_got2:.3g}. Compare v.grad with n, and use abs(), or a gap in one direction is hidden."
</script>
<div data-hint><code>f</code> takes separate arguments, so pass the list as <code>f(*inputs)</code>. The result is a Value, and it has <code>.backward()</code>.</div>
<div data-hint>The gap of one input is <code>abs(v.grad - n)</code>.</div>
</py-cell>

The gaps are not exactly zero, because nudging is a measurement with a small error of its own.

## Break it

<break-it id="b1">

**Experiment 1: overwrite instead of add.** One character is missing: `parent.grad = …` where `+=` should be. The model is the same, and the right slope for `w` is -18.

<predict-q id="b1-p" kind="number" answer="-9">

What is `w.grad` now?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · = instead of +=" uses="value_engine">
<script type="text/x-python" data-part="starter">
def backward_overwrite(out):
    out.grad = 1.0
    for v in reversed(in_order(out)):
        for parent, slope in zip(v.parents, v.slopes):
            parent.grad = slope * v.grad          # the bug

m = tiny_model()
backward_overwrite(m["loss"])
print("nudged:   ", [round(s, 3) for s in nudge(squared_error, [2.0, 3.0, 1.0, 10.0])])
print("overwrite:", [m[name].grad for name in "wxbt"])

p, q = Value(4.0), Value(5.0)
out = p * q + 1
backward_overwrite(out)
print("p * q + 1:", p.grad, q.grad, " nudged:", [round(s, 3) for s in nudge(lambda p, q: p * q + 1, [4.0, 5.0])])
</script>
</py-cell>

<div slot="why">

**-9.** `loss` sent -3 to `error` twice, and only the second was kept. Everything behind `error` inherits the mistake, so all four slopes are half of what they should be.

Look at the last line of output. In `p * q + 1` nothing is used twice, and the bug does not show. A test on a simple formula passes. micrograd's own tutorial meets this: the video has a chapter called "fixing a backprop bug when one node is used multiple times".

So test with a formula that uses a value twice. Real networks always do: each weight is used for every example.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the wrong order.** We walk level by level from the output, the way you would crawl a site: first `out`, then its parents, then their parents. The formula is `h = x * 2`, `out = h + h * h`, at `x = 3`. Nudging says the slope for `x` is 26.

<predict-q id="b2-p" kind="choice">

After the walk, which slopes are right?

- Both `h.grad` and `x.grad`
- <span data-correct>`h.grad` is right and `x.grad` is wrong</span>
- `h.grad` is wrong and `x.grad` is right

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · level by level" uses="value_engine">
<script type="text/x-python" data-part="starter">
def by_level(out):
    order = [out]
    for v in order:                       # the list grows while we read it
        for parent in v.parents:
            if parent not in order:
                order.append(parent)
    return order

def walk(order):
    order[0].grad = 1.0
    for v in order:
        for parent, slope in zip(v.parents, v.slopes):
            parent.grad += slope * v.grad

for label, find in [("level by level", by_level), ("topological", lambda out: in_order(out)[::-1])]:
    x = Value(3.0)
    h = x * 2
    out = h + h * h
    walk(find(out))
    print(f"{label:15} h.grad = {h.grad}   x.grad = {x.grad}")
print("nudged x:", round(nudge(lambda x: x * 2 + (x * 2) * (x * 2), [3.0])[0], 3))
</script>
</py-cell>

<div slot="why">

**`h` is right and `x` is wrong: 13 and 2.** `h` is a direct parent of `out`, so it took its turn second, when only 1 had arrived. It sent 2 × 1 to `x`. Then `h * h` took its turn and sent 12 more to `h`. `h.grad` became 13, too late. `x` never heard about it.

This is a race condition without threads: a reader took a total before the last writer had finished.

The shape is not exotic. "Add the input to a processed copy of itself" is how the blocks of a [transformer](#/l/3-transformer/residuals-and-layernorm) are wired, and in the small model of this lesson the wrong order would have passed.

</div>
</break-it>

## In real models

What we expect to last:

- **One walk back gives every slope.** The cost does not grow with the number of questions. That is the reason models with billions of weights can be trained at all.
- **The algorithm is the one you wrote.** Karpathy writes of his scalar version that it is "the same algorithm that PyTorch's `loss.backward()` runs, just on scalars instead of tensors". A scalar is a single number, and a tensor is an array of them.
- **Slopes are added, and stay until you clear them.** This is documented behaviour in PyTorch, not an accident.
- **Nudging is the test, not the method.** PyTorch ships the same check as `gradcheck`.

<right-now checked="2026-12-26">

**The same parts in PyTorch 2.16**, from its documentation. We did not run PyTorch. <claim-tag kind="documented"></claim-tag>

| Yours | PyTorch |
|---|---|
| `loss.backward()` | `loss.backward()`. It "computes the gradient of current tensor wrt graph leaves" |
| `loss.grad = 1.0` | The default for a single number: "essentially equivalent to calling `backward(torch.tensor(1.0))`" |
| `parent.grad += …` | "This function accumulates gradients in the leaves" |
| every Value keeps its `grad` | By default only leaves do |
| you may walk the same graph twice | Refused unless you pass `retain_graph=True` |
| `worst_gap` | `torch.autograd.gradcheck`, which compares with "small finite differences" (nudges) and expects double precision |
| set each `grad` back to 0 | `optimizer.zero_grad()`. By default it sets them to `None` |

Sources: [Tensor.backward](https://docs.pytorch.org/docs/2.16/generated/torch.Tensor.backward.html) · [Automatic differentiation tutorial](https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html) · [gradcheck](https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html) · [zero_grad](https://docs.pytorch.org/docs/2.16/generated/torch.optim.Optimizer.zero_grad.html)

</right-now>

### The outside check

micrograd's README prints an example that uses every operation, with its three results. This is the same example on our finished engine, which has a few more operations than yours.

<py-cell id="m1-readme" title="Run it · micrograd's README example" uses="value_engine">
<script type="text/x-python" data-part="starter">
a = Value(-4.0)
b = Value(2.0)
c = a + b
d = a * b + b**3
c += c + 1
c += 1 + c + (-a)
d += d * 2 + (b + a).relu()
d += 3 * d + (b - a).relu()
e = c - d
f = e**2
g = f / 2.0
g += 10.0 / f
g.backward()
print(f"{g.data:.4f} {a.grad:.4f} {b.grad:.4f}")
print("24.7041 138.8338 645.5773   <- printed in the README")
</script>
</py-cell>

**What to do with this as an engineer**

1. When you write your own operation or loss, run a gradient check on it before you train.
2. Test with a value that is used twice, at two depths.
3. When a slope is off by a clean factor such as 2, look for a missing or a repeated add.

## Go deeper

### What the walk costs

A model with `n` weights and one example: multiply each weight by an input, add everything, compare with the target, square.

<py-cell id="d-cost" title="Run it · nudging against one walk" uses="value_engine">
<script type="text/x-python" data-part="starter">
print("weights   operations   by nudging   by one walk back")
for n in (10, 100, 1000):
    weights = [Value(0.5) for _ in range(n)]
    total = weights[0] * 1.0
    for i, w in enumerate(weights[1:], start=2):
        total = total + w * float(i)
    error = total - 7.0
    loss = error * error
    ops = sum(1 for v in in_order(loss) if v.parents)
    print(f"{n:7} {ops:12,} {2 * n * ops:12,} {2 * ops:18,}")
</script>
</py-cell>

Nudging runs all operations twice for every weight. The walk back does one multiply-and-add for each parent of each operation. With 1,000 weights that is 4,002,000 against 4,002. The walk also needs one forward run, 2,001 operations. Ten times the weights costs nudging a hundred times the work, and the walk ten times.

The direction matters. Going back from the output is cheap because there is **one** output and many inputs. This is called reverse mode. With one input and many outputs, carrying slopes forward along with the calculation would be the cheap way. Training has one loss and many weights, so it goes in reverse.

### Leftover slopes

`backward` adds to whatever is in `grad`, including what the last call left.

<py-cell id="d-zero" title="Run it · two walks, no clearing" uses="value_engine">
<script type="text/x-python" data-part="starter">
w = Value(2.0)
for step in (1, 2):                       # a new graph each time, the same w
    error = w * 3.0 + 1.0 - 10.0
    (error * error).backward()
    print("new graph, walk", step, "w.grad =", w.grad)

m = tiny_model()                          # one graph, walked twice
m["loss"].backward()
m["loss"].backward()
print("same graph twice:   w.grad =", m["w"].grad)
</script>
</py-cell>

With a new graph each time, the second walk gives -36, which is -18 twice. So a training loop clears the slopes before each walk. Leaving them on purpose is also useful: walk back for four small batches of examples, then update once, and you have the slopes of one large batch that did not fit in memory.

<figure class="hand-note">
<svg viewBox="0 0 440 104" role="img" aria-label="One step of training in order: clear the slopes, run forward, walk back, change the weights. Clearing is the step that is easy to forget.">
  <text x="12" y="40" font-size="20">clear</text>
  <path class="ink hl" d="M10 48 Q34 53 60 47"/>
  <path class="ink" d="M68 34 L92 34 M83 28 L94 34 L83 40"/>
  <text x="104" y="40" font-size="20">forward</text>
  <path class="ink" d="M180 34 L204 34 M195 28 L206 34 L195 40"/>
  <text x="216" y="40" font-size="20">walk back</text>
  <path class="ink" d="M308 34 L332 34 M323 28 L334 34 L323 40"/>
  <text x="344" y="40" font-size="20">update w</text>
  <text x="12" y="86" font-size="16" class="soft">forget the first one, and old slopes join the new ones</text>
</svg>
</figure>

The same graph twice gives -90, not -36. The steps in between also kept their old `grad`, and they passed the old part on again. After the first walk, `error`, `pred` and `wx` each hold -6, and `w` holds -18. In the second walk, `error` goes to -12, `pred` to -18 and `wx` to -24. So `w` gets 3 × -24 = -72 on top of its -18. micrograd's engine printed the same two numbers, -36 and -90, when we ran it. PyTorch refuses a second walk by default, and it keeps slopes on the leaves only.

### A graph that is too deep

`visit` calls itself once for each step back. Add up the loss of 1,000 examples with `total = total + loss`, and the graph is 1,000 additions deep. Python stops at about 1,000 nested calls, and in the browser a cell stops at about 200. micrograd's `build_topo` is recursive too.

The cure is to keep your own stack. The trick is to put a Value on it twice: once to look at its parents, and once to come back when they are finished.

<py-cell id="d1-stack" title="Exercise · the order without recursion" uses="value_engine">
<script type="text/x-python" data-part="starter">
def in_order_stack(out):
    order, seen = [], set()
    todo = [(out, False)]                 # (a Value, are its parents finished?)
    while todo:
        v, finished = todo.pop()          # the last one put on
        if finished:
            ____
        elif v not in seen:
            seen.add(v)
            ____                          # come back to v later
            for parent in v.parents:
                todo.append((parent, False))
    return order

total, chain = Value(0.0), []
for i in range(5000):
    total = total + 1.0
    chain.append(total)
try:
    print("Values in order:", len(in_order_stack(total)))
finally:
    for v in chain:                       # unlink them: Python in a browser can crash
        v.parents = ()                    # when it frees a chain this deep in one go
</script>
<script type="text/x-python" data-part="solution">
def in_order_stack(out):
    order, seen = [], set()
    todo = [(out, False)]                 # (a Value, are its parents finished?)
    while todo:
        v, finished = todo.pop()          # the last one put on
        if finished:
            order.append(v)
        elif v not in seen:
            seen.add(v)
            todo.append((v, True))        # come back to v later
            for parent in v.parents:
                todo.append((parent, False))
    return order

total, chain = Value(0.0), []
for i in range(5000):
    total = total + 1.0
    chain.append(total)
try:
    print("Values in order:", len(in_order_stack(total)))
finally:
    for v in chain:                       # unlink them: Python in a browser can crash
        v.parents = ()                    # when it frees a chain this deep in one go
</script>
<script type="text/x-python" data-part="check">
_x = Value(3.0)
_h = _x * 2
_out = _h + _h * _h
_order = in_order_stack(_out)
assert len(_order) == 5, f"This graph has five Values: x, the 2, h, h * h and out. Your list has {len(_order)}. Append v when `finished` is True, and put (v, True) back on the stack the first time you see it."
_at = {id(v): i for i, v in enumerate(_order)}
assert all(_at[id(p)] < _at[id(v)] for v in _order for p in v.parents), "Some Value comes before one of its parents. Put (v, True) on the stack BEFORE the parents: what goes on last comes off first."
assert _order[-1] is _out, "The output should be the last in the list."
</script>
<div data-hint>When <code>finished</code> is true, all parents are already in the list. It is v's turn: <code>order.append(v)</code>.</div>
<div data-hint>To come back later, put the same Value on again with the other flag: <code>todo.append((v, True))</code>. It has to go on before the parents do.</div>
</py-cell>

### Add an operation, and meet a corner

A new operation needs two things: the forward number, and one local slope for each parent. Nothing else in the engine changes.

Two that networks need. `v ** n` for a plain number `n` has the slope `n * v ** (n - 1)`: for `v ** 2` that is `2 * v`, the -6 you know. And [[relu]] keeps a positive number and turns a negative one into 0. The [neuron lesson](#/l/1-neural-networks/a-neuron) shows why a network wants it. Work out its slope from what it does.

<py-cell id="d2-ops" title="Exercise · power and relu" uses="value_engine">
<script type="text/x-python" data-part="starter">
def power(v, n):
    return Value(v.data ** n, (v,), f"**{n}", (____,))

def relu(v):
    positive = v.data > 0
    return Value(v.data if positive else 0.0, (v,), "relu", (____,))

for number in (3.0, -3.0, 0.0):
    v = Value(number)
    relu(v).backward()
    nudged = nudge(lambda x: max(x, 0.0), [number])[0]
    print(f"relu at {number:4}: grad {v.grad}   nudged {nudged:.3f}")
v = Value(2.0)
power(v, 3).backward()
print("x ** 3 at 2: grad", v.grad, "  nudged", round(nudge(lambda x: x ** 3, [2.0])[0], 3))
</script>
<script type="text/x-python" data-part="solution">
def power(v, n):
    return Value(v.data ** n, (v,), f"**{n}", (n * v.data ** (n - 1),))

def relu(v):
    positive = v.data > 0
    return Value(v.data if positive else 0.0, (v,), "relu", (1.0 if positive else 0.0,))

for number in (3.0, -3.0, 0.0):
    v = Value(number)
    relu(v).backward()
    nudged = nudge(lambda x: max(x, 0.0), [number])[0]
    print(f"relu at {number:4}: grad {v.grad}   nudged {nudged:.3f}")
v = Value(2.0)
power(v, 3).backward()
print("x ** 3 at 2: grad", v.grad, "  nudged", round(nudge(lambda x: x ** 3, [2.0])[0], 3))
</script>
<script type="text/x-python" data-part="check">
for _n, _p in [(3.0, 2), (2.0, 3), (4.0, -1)]:
    _v = Value(_n)
    power(_v, _p).backward()
    _want = nudge(lambda x: x ** _p, [_n])[0]
    assert abs(_v.grad - _want) < 1e-5, f"For {_n} ** {_p}, nudging gives {_want:.4f} and your slope is {_v.grad}. The slope is n times v.data to the power n - 1."
for _n, _want in [(5.0, 1.0), (0.5, 1.0), (-5.0, 0.0)]:
    _v = Value(_n)
    relu(_v).backward()
    assert _v.grad == _want, f"relu at {_n}: move the input a little. The output moves {'just as far' if _want else 'not at all'}, so the slope is {_want}. Yours is {_v.grad}."
</script>
<div data-hint><code>n * v.data ** (n - 1)</code>. Use <code>v.data</code>, a plain number.</div>
<div data-hint>For a positive input the output is the input, so it moves just as far. For a negative input the output stays 0.</div>
</py-cell>

At exactly 0 the two disagree: 0 and 0.5. Neither is a mistake. The function has a corner there, flat on one side and rising on the other, so no single slope exists. Nudging looks at both sides and reports the average. PyTorch's notes give rules for such points, and warn that `gradcheck` may fail there. Test away from the corners.

### How small should a nudge be?

For `x ** 3` at 2 the exact slope is 12. This is how far off the nudged slope is, from our script:

| Nudge `h` | Error of the slope |
|---|---|
| 0.1 | 0.01 |
| 0.0001 | 0.00000001 |
| 0.0000000001 | 0.000001 |
| 0.000000000001 | 0.001 |

Smaller is better, and then it gets worse. A Python float keeps about 16 digits. With a tiny nudge the two outputs share almost all of them, and the subtraction keeps the noise. PyTorch asks for double precision (that same 16-digit float) in `gradcheck` for this reason.

A check also needs a tolerance. For a slope of 1,000, a gap of 0.001 is good. For a slope of 0.0001, it is a failure. Compare the gap with the size of the slopes.

### Common bugs

| Symptom | Likely cause | How to check |
|---|---|---|
| All slopes are half, or a third | `=` instead of `+=` | A formula that uses a value twice |
| Slopes double, then triple, over the steps | Not cleared between walks | Print one `grad` after each walk |
| Right on simple formulas, wrong on `h + f(h)` | The order | Compare `in_order` with the parents, as in step 3 |
| A `grad` stays 0 | The value is not in the graph: someone used `.data` or a plain number. Or a `relu` was negative | Is it in `in_order(loss)`? |
| Slopes disagree with nudging after an edit | A number was changed between forward and backward | Run forward again |

The last row depends on the design. We take `p = w * x` at `x = 3`, then set `x.data = 100`, then walk back. Our engine stored the slope 3 during the forward run, and gives 3. micrograd reads `x.data` during the walk, and gave 100 when we ran it. PyTorch counts changes to the arrays it saved, and its notes say that "an error is raised".

### Harder exercises

1. Write `zero_grads(out)` with `in_order`, and use it so that walking the same graph twice gives -18 both times.
2. Add `exp(v)`, using `math.exp`. Its slope is its own output. Prove it with `worst_gap`-style nudging at three points.
3. `worst_gap` gives one number. Return a list of failing inputs with both slopes, and make the tolerance relative.
4. The gradient of a million weights cannot be nudged. How would you check a large model's backward pass with 20 nudges? What could you miss?

### Interview questions

**Explain backpropagation to an engineer who has never trained a model.**
Record every operation of the forward run. Start at the loss with a slope of 1. Go through the operations in reverse, and give each input the operation's own slope times the slope that arrived. Add up what comes from several uses. At the end each weight holds how fast the loss moves when it moves.

**Why must gradients be accumulated and not assigned?**
A value that is used twice affects the loss along two roads, and the total effect is the sum. With assignment the last road wins.

**Why topological order? Would a breadth-first walk do?**
A value may pass its slope on only when all its users have reported. Breadth-first breaks this when a value is used at two depths, as in `h + f(h)`. The value itself may end up right while everything behind it is wrong.

**Why not find the gradient by nudging each weight?**
Two forward runs for each weight, against one forward run and one walk back for all. And nudging is a measurement with rounding error. It is the right tool for testing.

**You wrote a custom loss and training is poor. How do you test the gradient?**
A gradient check in double precision on small random inputs, away from corners, with a relative tolerance and with shared values in the formula. If it passes, the gradient is not the problem.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="slope * v.grad, added">

A Value `v` takes its turn. What does it send to each parent, and what does the parent do with it?

<div slot="answer">

The local slope for that parent, times `v.grad`. The parent adds it to its own `grad`, because it may have been used more than once.

</div>
</recall-q>
<recall-q id="r2">

`h = x * 2`, `out = h + h * h`. Why does a level-by-level walk get `h.grad` right and `x.grad` wrong?

<div slot="answer">

`h` takes its turn after the share from `out` and before the share from `h * h`. It passes on a total that is not finished. Topological order makes a Value wait for everyone who used it.

</div>
</recall-q>
<recall-q id="r3">

How do you test an engine's slopes without trusting the engine, and where does that test disagree for a good reason?

<div slot="answer">

Nudge each input up and down on plain numbers and compare. At a corner, such as `relu` at 0, no single slope exists: the engine says 0 and nudging says 0.5.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-micrograd,karpathy-micrograd-video,karpathy-microgpt-post,pytorch-autograd-tutorial,pytorch-gradcheck"></res-list>
