---
id: 1-neural-networks/linear-regression
title: Classical ML 1: linear regression
build: A line fitted in two ways, by one formula and by gradient descent. Then a fit with several inputs that splits the time of a model call into its parts, and an alert that says when a disk will be full.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["weights", "dot-product"]
widget: linear-regression
sources:
  - Prometheus documentation, Query functions | https://prometheus.io/docs/prometheus/latest/querying/functions/ | opened 2026-12-26
  - scikit-learn 1.10 user guide, Linear Models | https://scikit-learn.org/stable/modules/linear_model.html | opened 2026-12-26
  - Zinkevich, Rules of Machine Learning | https://developers.google.com/machine-learning/guides/rules-of-ml | opened 2026-12-26
  - Hastie, Tibshirani and Friedman, The Elements of Statistical Learning (book page) | https://hastie.su.domains/ElemStatLearn/ | 2nd edition, 12th printing 2017
---

Your monitoring may already contain a trained model. An alert that says "this disk will be full in four hours" takes the last readings, fits a straight line through them and reads the line at a later time. Fitting a line, or its version with many inputs, is called [[linear regression|linear-regression]]. It is the smallest model that people run in production, and it shows something the large ones cannot: the exact best weights, from a formula, with no training loop.

### What runs on this page

- **Made-up data**: five hourly readings of a disk, one disk with a leak, and 80 calls to a language model with the time each took. We planted the truth in the calls, so you can see how close the fit comes.
- **Plain Python.** Every number is computed here. No language model runs.
- The word regression here means "predict a number". It has nothing to do with a regression in a test suite.

## Predict

A disk of 100 GB, read once an hour: 51, 52, 55, 60, 62 GB. A colleague takes the first and the last reading, 11 GB in 4 hours, and computes 13.8 hours until it is full.

<predict-q id="p-full" kind="choice">

You fit a line through all five readings instead. When is the disk full?

- At the same time, since a line is a line
- <span data-correct>About an hour earlier</span>
- About an hour later

<div slot="reveal">

**Earlier: 12.7 hours.** The best line rises 3 GB an hour, not 2.75. The first reading happens to lie 1 GB above that line, and a rule that uses only two readings believes both of them completely. The line lets all five vote.

</div>
</predict-q>

## Play

The five readings and a line. The thin vertical strokes are the misses: how far the line is from each reading. Three things to try:

1. Move the slope and the start by hand, and get the loss as low as you can. Then press **Use the formula**.
2. Press **Reset the line**, then **10 steps downhill** a few times. How many steps does [gradient descent](#/l/1-neural-networks/gradient-descent) need to arrive where the formula went at once?
3. Pull the last reading up to 80. How far does one reading move the line, and the hour when the disk is full?

<line-bench id="lb"></line-bench>

The player runs the formula on your readings, one column at a time. It stops twice to ask you something.

<flow-player flow="line-by-formula" input-from="#lb" title="The best line, from five readings"></flow-player>

## The idea

### A guess, a miss, and the best line

<catch-up id="weights">

In this lesson: the model has two for the disk. `w` is the GB added per hour, and `b` is the GB at hour 0.

</catch-up>

The model is one line of code:

```python
guess = w * hour + b
```

`w` is the **slope** and `b` is the [[intercept]], the value at zero. For each reading, the guess minus the truth is a miss. In statistics books the truth minus the guess is called the [[residual]]. The best line is the one with the lowest [mean squared error](#/l/1-neural-networks/loss-functions): the average of the squared misses.

### Two roads to the same place

**Downhill.** Start anywhere, measure the slope of the loss, step against it, repeat. This works for any model.

**By formula.** For a line the loss is a bowl with one lowest point. At that point every slope of the loss is zero, and for a line you can solve "slope = 0" with school algebra. The result is a [[closed form|closed-form]]: a formula that gives the answer directly, without a loop.

```python
w = sum((x - mean_x) * (y - mean_y)) / sum((x - mean_x) ** 2)
b = mean_y - w * mean_x
```

(`sum` stands for the sum over all readings.) In words: each reading says how far it is from the average hour, and how far from the average fill. Readings that are late *and* full vote for a rising line. Readings far from the middle in time have more say. And `b` makes the line pass through the point of averages.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Five readings and a line through their middle point. The point of averages lies on the line. The points far from the middle hour pull hardest.">
  <path class="ink" d="M30 16 L30 200 L286 200"/>
  <path class="ink hl" d="M36 176 L276 44"/>
  <circle cx="44" cy="160" r="4" class="ink"/><circle cx="98" cy="150" r="4" class="ink"/><circle cx="154" cy="124" r="4" class="ink"/><circle cx="210" cy="72" r="4" class="ink"/><circle cx="264" cy="50" r="4" class="ink"/>
  <path class="ink" d="M155 111 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0"/>
  <text x="170" y="146" font-size="16">both averages</text>
  <text x="170" y="164" font-size="16">meet here</text>
  <text x="36" y="224" font-size="16" class="soft">far from the middle hour:</text>
  <text x="36" y="243" font-size="16" class="soft">more say in the slope</text>
</svg>
</figure>

<predict-q id="i-sum" kind="number" answer="0" tolerance="0.001">

On the best line, add up the five misses, with their signs. What do you get?

<div slot="reveal">

**0.** They are −1, +1, +1, −1 and 0. If the sum were above zero, moving the whole line down would lower the loss, so it would not be the best line yet. This is a free test for any linear regression that has an intercept.

</div>
</predict-q>

### Several inputs

Most questions have more than one input. The time of a call to a language model depends on how much it reads and how much it writes:

```python
seconds = fixed + a * thousands_read + c * hundreds_written
```

<catch-up id="dot-product">

In this lesson: the guess is a dot product. The row `[1, 10, 4]` (a constant 1, 10 thousand tokens read, 4 hundred written) times the weights `[0.5, 0.1, 1.5]` gives 0.5 + 1 + 6 = 7.5 seconds.

</catch-up>

<figure class="hand-note">
<svg viewBox="0 0 440 110" role="img" aria-label="Row 1, 10, 4 times weights 0.5, 0.1, 1.5 is 7.5 seconds">
  <text x="14" y="30" font-size="19">[1, 10, 4] · [0.5, 0.1, 1.5]</text>
  <path class="ink" d="M150 40 L150 60 M143 52 L150 62 L157 52"/>
  <text x="14" y="88" font-size="19">0.5 + 1 + 6 = 7.5 s</text>
  <path class="ink hl" d="M12 97 Q100 102 190 96"/>
</svg>
</figure>

An input column is called a [[feature]]. The constant 1 in front is a trick: its weight is the intercept, so all weights are treated alike. The two roads stay the same. Downhill has more slopes, and the formula becomes a small set of equations.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `HOURS` and `USED` for the disk. `CALLS` holds 40 rows `[1, thousands read, hundreds written]`, and `SECONDS` their times. `guess(row, weights)` is the dot product, `mse(rows, ys, weights)` the loss.

### Step 1: the formula

<py-cell id="s1-line" title="Step 1 · the best line at once" uses="line_fit">
<script type="text/x-python" data-part="starter">
def fit_line(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)          # the averages
    together = sum(____ for x, y in zip(xs, ys))           # both distances, multiplied
    spread = sum((x - mx) ** 2 for x in xs)
    w = ____
    b = my - w * mx
    return w, b

w, b = fit_line(HOURS, USED)
print("slope", w, " start", b)
misses = [w * x + b - y for x, y in zip(HOURS, USED)]
print("misses", misses, " sum", sum(misses))
</script>
<script type="text/x-python" data-part="solution">
def fit_line(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)          # the averages
    together = sum((x - mx) * (y - my) for x, y in zip(xs, ys))   # both distances, multiplied
    spread = sum((x - mx) ** 2 for x in xs)
    w = together / spread
    b = my - w * mx
    return w, b

w, b = fit_line(HOURS, USED)
print("slope", w, " start", b)
misses = [w * x + b - y for x, y in zip(HOURS, USED)]
print("misses", misses, " sum", sum(misses))
</script>
<script type="text/x-python" data-part="check">
_w, _b = fit_line([0, 1, 2], [1, 3, 5])
assert abs(_w - 2) < 1e-9, f"The points (0, 1), (1, 3), (2, 5) lie on a line with slope 2. Yours is {_w}. The slope is together / spread, and together adds up (x - mx) * (y - my)."
assert abs(_b - 1) < 1e-9, f"That line starts at 1. Yours starts at {_b}. Keep the line for b as it was."
_w, _b = fit_line(HOURS, USED)
assert abs(_w - 3) < 1e-9 and abs(_b - 50) < 1e-9, f"For the disk the slope is 3 and the start 50. Yours are {_w} and {_b}. Use the distances from the averages, not x and y themselves."
</script>
<div data-hint>The two distances are <code>x - mx</code> and <code>y - my</code>.</div>
<div data-hint><code>(x - mx) * (y - my)</code>, and then <code>together / spread</code>.</div>
</py-cell>

3 GB an hour, starting from 50. No rate to choose, no steps, no "is it finished?".

### Step 2: downhill, for any number of inputs

You wrote the two slopes of a line in the gradient descent lesson. This version works for a row of any length. The rule is the same for each weight: the average of `2 * miss * its input`.

<py-cell id="s2-down" title="Step 2 · the same answer, step by step" uses="line_fit">
<script type="text/x-python" data-part="starter">
def gradient(rows, ys, weights):
    misses = [____ for row, y in zip(rows, ys)]            # guess minus truth, one per row
    slopes = []
    for j in range(len(weights)):
        slopes.append(2 * sum(m * ____ for m, row in zip(misses, rows)) / len(ys))
    return slopes

def descend(rows, ys, rate, steps):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        weights = [w - rate * g for w, g in zip(weights, gradient(rows, ys, weights))]
    return weights

disk = [[1, h] for h in HOURS]                             # the 1 carries the intercept
for steps in (10, 100, 300):
    print(f"{steps:>4} steps: start, slope =", show(descend(disk, USED, 0.1, steps)))
</script>
<script type="text/x-python" data-part="solution">
def gradient(rows, ys, weights):
    misses = [guess(row, weights) - y for row, y in zip(rows, ys)]            # guess minus truth, one per row
    slopes = []
    for j in range(len(weights)):
        slopes.append(2 * sum(m * row[j] for m, row in zip(misses, rows)) / len(ys))
    return slopes

def descend(rows, ys, rate, steps):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        weights = [w - rate * g for w, g in zip(weights, gradient(rows, ys, weights))]
    return weights

disk = [[1, h] for h in HOURS]                             # the 1 carries the intercept
for steps in (10, 100, 300):
    print(f"{steps:>4} steps: start, slope =", show(descend(disk, USED, 0.1, steps)))
</script>
<script type="text/x-python" data-part="check">
_g = gradient([[1, 2]], [10], [0, 0])
assert _g[0] < 0, f"One row, weights at 0, truth 10: the guess is too low, so the slopes must be negative. Yours are {_g}. The miss is the guess minus the truth."
assert _g == [-20, -40], f"For the row [1, 2] with truth 10 and weights 0 the slopes are [-20, -40]: 2 * (-10) * 1 and 2 * (-10) * 2. Yours are {_g}. Multiply each miss by row[j], the input that belongs to weight j."
_b, _w = descend([[1, h] for h in HOURS], USED, 0.1, 300)
assert abs(_w - 3) < 0.001 and abs(_b - 50) < 0.001, f"After 300 steps the line should be 50 and 3. Yours is {_b} and {_w}. Leave descend as it was."
</script>
<div data-hint>The guess for a row is <code>guess(row, weights)</code>. Subtract <code>y</code>.</div>
<div data-hint>Weight number <code>j</code> is multiplied by the input <code>row[j]</code>.</div>
</py-cell>

After 10 steps the line starts at 26 instead of 50. After 300 it agrees with the formula to three decimals. Same bowl, same lowest point.

### Step 3: the formula for many inputs

With three weights, "every slope is zero" is three equations with three unknowns. They are called the [[normal equations|normal-equations]]. Building them needs one table, and you know the operation: multiply two columns row by row and add up. `solve` is given. It does the school method, where you subtract equations from each other until each has one unknown left.

<py-cell id="s3-many" title="Step 3 · what does each part of a call cost?" uses="line_fit" needs="s2-down">
<script type="text/x-python" data-part="starter">
def fit(rows, ys):
    k = len(rows[0])
    table = [[sum(____ for r in rows) for j in range(k)] for i in range(k)]     # column i times column j
    right = [sum(____ for r, y in zip(rows, ys)) for i in range(k)]             # column i times the truth
    return solve(table, right)

exact = fit(CALLS, SECONDS)
print("                       fixed   per 1,000 read   per 100 written")
print("formula:       ", show(exact), "  loss", round(mse(CALLS, SECONDS, exact), 4))
for steps in (100, 1000, 5000):
    slow = descend(CALLS, SECONDS, 0.005, steps)
    print(f"{steps:>5} steps:   ", show(slow), "  loss", round(mse(CALLS, SECONDS, slow), 4))
</script>
<script type="text/x-python" data-part="solution">
def fit(rows, ys):
    k = len(rows[0])
    table = [[sum(r[i] * r[j] for r in rows) for j in range(k)] for i in range(k)]     # column i times column j
    right = [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(k)]             # column i times the truth
    return solve(table, right)

exact = fit(CALLS, SECONDS)
print("                       fixed   per 1,000 read   per 100 written")
print("formula:       ", show(exact), "  loss", round(mse(CALLS, SECONDS, exact), 4))
for steps in (100, 1000, 5000):
    slow = descend(CALLS, SECONDS, 0.005, steps)
    print(f"{steps:>5} steps:   ", show(slow), "  loss", round(mse(CALLS, SECONDS, slow), 4))
</script>
<script type="text/x-python" data-part="check">
_rows, _ys = [[1, 0, 1], [1, 1, 0], [1, 1, 1], [1, 2, 5]], [7, 4, 9, 31]
try:
    _f = fit(_rows, _ys)
except ValueError as e:
    raise AssertionError(f"solve found no single answer ({e}). Is the table column i times column j, r[i] * r[j]?")
assert all(abs(a - t) < 1e-6 for a, t in zip(_f, [2, 2, 5])), f"These four rows were made with the weights 2, 2 and 5. Yours are {[round(v, 3) for v in _f]}. The table adds up r[i] * r[j], and the right side adds up r[i] * y."
</script>
<div data-hint>Both gaps are products inside a sum over the rows. The table does not use <code>y</code>. <code>no single answer</code> means you added where you should multiply.</div>
<div data-hint><code>r[i] * r[j]</code> and <code>r[i] * y</code>.</div>
</py-cell>

We planted 0.4 s fixed, 0.1 per thousand read and 1.5 per hundred written, plus noise of up to half a second. The fit says 0.526, 0.084 and 1.504. From nothing but total times it has split a call into its parts. Now you can answer "what if replies were half as long?" without touching the service.

Downhill needs 5,000 steps to get there, and the formula one solve.

### Step 4: from a line to an alert

<py-cell id="s4-alert" title="Step 4 · hours until full" uses="line_fit" needs="s1-line">
<script type="text/x-python" data-part="starter">
def hours_left(xs, ys, limit):
    """Hours from the last reading until the line reaches the limit. None when it never will."""
    w, b = fit_line(xs, ys)
    if ____:                                   # a line that does not rise
        return None
    full_at = ____                             # the hour x where w * x + b equals the limit
    return full_at - xs[-1]

print("disk full in", round(hours_left(HOURS, USED, 100), 2), "hours")
print("shrinking disk:", hours_left([0, 1, 2], [60, 55, 50], 100))
</script>
<script type="text/x-python" data-part="solution">
def hours_left(xs, ys, limit):
    """Hours from the last reading until the line reaches the limit. None when it never will."""
    w, b = fit_line(xs, ys)
    if w <= 0:                                 # a line that does not rise
        return None
    full_at = (limit - b) / w                  # the hour x where w * x + b equals the limit
    return full_at - xs[-1]

print("disk full in", round(hours_left(HOURS, USED, 100), 2), "hours")
print("shrinking disk:", hours_left([0, 1, 2], [60, 55, 50], 100))
</script>
<script type="text/x-python" data-part="check">
_h = hours_left(HOURS, USED, 100)
assert _h is not None, "The disk is filling, so there is an answer. Return None only when the slope is zero or below."
assert abs(_h - 12.6667) < 0.001, f"The line 3x + 50 reaches 100 at hour 16.67, and the last reading was at hour 4: 12.67 hours left. Yours is {_h}. Solve w * x + b = limit for x."
try:
    _flat = hours_left([0, 1, 2], [50, 50, 50], 100)
except ZeroDivisionError:
    raise AssertionError("A flat disk crashed the alert: the slope is 0 and you divided by it. Test w <= 0, not w < 0.")
assert _flat is None and hours_left([0, 1], [9, 8], 100) is None, "A flat or shrinking disk never reaches the limit. Return None for a slope of zero or below."
</script>
<div data-hint>From <code>w * x + b = limit</code>, move <code>b</code> to the other side, then divide.</div>
<div data-hint><code>w &lt;= 0</code> and <code>(limit - b) / w</code>.</div>
</py-cell>

That is a complete production model: fitted at every evaluation, two weights, no model file.

## Break it

<break-it id="b1">

**Experiment 1: a leak in the last four hours.** For 20 hours a disk grew by half a GB an hour. Then a debug log was left on, and it grows by 6 GB an hour. Now it holds 64 of 100 GB, so it will be full in 6 hours. Your alert fits a line through the last 24 hours.

<predict-q id="b1-p" kind="choice">

How many hours does the alert say are left?

- About 6
- About 20
- <span data-correct>More than 50</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one disk, three windows" uses="line_fit" needs="s1-line,s4-alert">
<script type="text/x-python" data-part="starter">
hours, used = leaking_disk()
print("now:", used[-1], "GB   truth:", (100 - used[-1]) / 6, "hours left")
for window in (24, 12, 4):
    xs, ys = hours[-window - 1:], used[-window - 1:]
    print(f"last {window:>2} h: slope {fit_line(xs, ys)[0]:.2f}, {hours_left(xs, ys, 100):.1f} hours left")
</script>
</py-cell>

<div slot="why">

**52 hours**, when the truth is 6. The line is the best line for its data. The data has two different stories in it, and one line can only tell their average: 0.97 GB an hour.

A window of 12 hours says 22. One of 4 gets it right, and with real, noisy readings it would also shout at every nightly backup. So the window is the real decision. The fit cannot make it for you: the loss tells you how well the line describes the past, not whether the past still applies. Reading a line beyond its data is [[extrapolation]].

A practical alert asks two questions: does a short window say "soon", *and* is the disk already fairly full?

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one more column, which says the same thing.** Someone adds the number of *characters* written, in hundreds. It is about four times the tokens, so it carries no news. We fit the model twice, on the first 20 calls and on the last 20.

<predict-q id="b2-p" kind="choice">

What happens to the weight for tokens written, which was about 1.5?

- It stays near 1.5 and characters gets about 0
- The two share it, about 0.75 each
- <span data-correct>It becomes far too large, and characters gets a negative weight</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · twins in the data" uses="line_fit" needs="s2-down,s3-many">
<script type="text/x-python" data-part="starter">
wide = with_characters(CALLS)
first, last = fit(wide[:20], SECONDS[:20]), fit(wide[20:], SECONDS[20:])
print("                 fixed  1,000 read  100 written  100 characters")
print("first 20 calls", show(first))
print("last 20 calls ", show(last))

call = [1, 10, 4, 16]                   # 400 tokens, 1,600 characters
broken = [1, 10, 4, 0]                  # the same call, but the character counter failed
for name, row in (("a normal call", call), ("counter failed", broken)):
    print(f"{name:<15}", round(guess(row, first), 1), "s and", round(guess(row, last), 1), "s")
</script>
</py-cell>

<div slot="why">

**15.8 for tokens and −3.6 for characters.** On the other half it is 12.9 and −2.9. There are four characters per token, and 15.83 − 4 × 3.58 is 1.51: the old weight again. Only the *sum* of the effects is fixed by the data. How it is split between the twins is decided by the noise.

For a normal call this does no harm: 7.3 s and 7.5 s. Then a counter fails and sends 0, and the model says **65 seconds**. The two large weights no longer cancel.

Columns that can be predicted from each other are called [[collinear|collinearity]]. Two lessons. A weight is not "how important this input is", unless the columns are unrelated. And large weights with opposite signs are a warning. An exact copy is worse: `solve` finds no single answer. Go deeper has the cure.

</div>
</break-it>

## In real models

- **Alerts.** In Prometheus, `predict_linear(v, t)` "predicts the value of time series `t` seconds from now", based on the readings in `v`, "using simple linear regression". Its sibling `deriv` returns the slope, your `w`. Both need at least two readings, and both should be used only with gauges, values that can go up and down such as disk use. An alert for step 4 is `predict_linear(free_bytes[4h], 6 * 3600) < 0`, where `free_bytes` stands for your metric. We did not run it. The `[4h]` is the window of Experiment 1.
- **Capacity and latency planning.** Step 3 on your own request log gives the fixed time, the time per token read and the time per token written. Plan with them, and check first that the service behaves like a line: under load, waiting time does not. See [latency](#/l/12-production/measuring-latency).
- **Every layer of a network.** A [linear layer](#/l/1-neural-networks/matrices) is this model with several outputs. What makes a network more than one regression is the bend between the layers, which you meet in [A neuron](#/l/1-neural-networks/a-neuron).
- **A first model.** Rule 14 of Google's *Rules of Machine Learning* recommends starting with an interpretable model. Of linear, logistic and Poisson regression it says: "Each prediction is interpretable as a probability or an expected value."

**What to do with this as an engineer**

1. Before a network, fit a line. Its error is the number that the network has to beat.
2. Plot the misses against time and against each input. A pattern in them is something the line cannot say.
3. Store the range of each input seen in training, and flag requests outside it.

## Go deeper

### Where the formula comes from

Three small steps, for one input.

1. The slope of the loss for `b` is `2 × average(miss)`. Set it to zero: the misses must average to zero. Since `miss = w·x + b − y`, their average is `w·mean_x + b − mean_y`. So `b = mean_y − w·mean_x`.
2. Put that `b` back into the miss: `miss = w·(x − mean_x) − (y − mean_y)`. Only distances from the averages are left.
3. The slope for `w` is `2 × average(miss × x)`. Set it to zero. Since the misses add up to zero, using `x − mean_x` in place of `x` changes nothing. So `w · sum((x − mean_x)²) = sum((x − mean_x)(y − mean_y))`. Divide.

In a paper the version with many inputs is

$$X^\top X \, w = X^\top y$$

`X` is `rows`, the table with one example per line. `Xᵀ` is the same table with rows and columns swapped. `XᵀX` is your `table`, `Xᵀy` your `right`, and `w` the list of weights. The word "normal" is an old one for "at a right angle": on the best fit, each input column has a dot product of zero with the misses.

### When the formula stops being a good idea

The table has one cell for every pair of columns. That is what decides.

| Columns | Cells in the table | Memory at 8 bytes a cell |
|---|---|---|
| 3 | 9 | nothing |
| 1,000 | 1 million | 8 MB |
| 100,000 | 10 billion | 80 GB |

Solving costs more still: about the cube of the number of columns. (The table is our arithmetic.) Gradient descent never builds the table. It holds one number per weight and can read the data in small batches.

| | Formula | Gradient descent |
|---|---|---|
| Settings to choose | none | rate, steps, batch size |
| Finished when | the solve ends | you decide |
| Many rows, few columns | very good | works, slower |
| Very many columns | too large | works |
| Any loss, any model | only squared error on a model that is linear in its weights | yes |

The last row is why networks are trained downhill: one bend in the model, and "slope = 0" has no such solution.

Libraries do not solve the equations the way you did. scikit-learn's page says that its least squares solution "is computed using the singular value decomposition of X", a method that copes better with nearly collinear columns, at a cost of `max(n, p) × min(n, p)²` for `n` rows and `p` columns. Use the library.

### Scale the inputs before you walk

In step 3 we had to use a rate of 0.005. At 0.01, a hundred steps end with weights in the billions and beyond. The column with thousands of tokens read holds the largest numbers, so it makes the sharpest slope, and that column sets the limit for all.

The cure is to bring every column to a similar size: subtract its average and divide by its typical distance from it. This is [[standardising|standardise]]. The formula does not need it. Descent does, and so does the penalty below. Compute the averages on the training rows only, store them with the weights, and apply the same ones when you serve.

### "Linear" means linear in the weights

The model adds up weight × column. A column may hold anything you compute first: `x²`, `log(x)`, or 1 on weekends and 0 otherwise. So linear regression can draw curves. The price is that you must think of the column. A network learns its own columns.

One trick is worth knowing. A power law, `y = a · xᵇ`, is a straight line after you take the [logarithm](#/l/1-neural-networks/logarithms-and-exponents) of both sides: `log y = log a + b · log x`. This is how [scaling laws](#/l/5-training/scaling-laws) of language models are drawn: loss against size on log axes, nearly a line ([Kaplan et al., figure 1](https://arxiv.org/abs/2001.08361)).

### Exercise: better than the lazy model?

A typical miss of 0.3 seconds: is that good? Compare with the laziest model, which answers with the average time for every call. The share of its squared error that you removed is called [[R²|r-squared]]. 1 is perfect, 0 is no better than the average, and below 0 is worse. Measure it on calls that were kept aside: `NEW_CALLS` and `NEW_SECONDS`.

<py-cell id="d1-r2" title="Exercise · R², on calls the fit never saw" uses="line_fit" needs="s2-down,s3-many">
<script type="text/x-python" data-part="starter">
def r_squared(rows, ys, weights, average):
    ours = sum((guess(row, weights) - y) ** 2 for row, y in zip(rows, ys))
    lazy = sum(____ for y in ys)                      # the squared misses of always answering `average`
    return ____

average = sum(SECONDS) / len(SECONDS)                 # from the training calls
both = fit(CALLS, SECONDS)
print("both inputs:   R2 =", round(r_squared(NEW_CALLS, NEW_SECONDS, both, average), 3),
      "  typical miss", round(mse(NEW_CALLS, NEW_SECONDS, both) ** 0.5, 2), "s")

short, short_new = [r[:2] for r in CALLS], [r[:2] for r in NEW_CALLS]
read_only = fit(short, SECONDS)                       # without the tokens written
print("only the reading: R2 =", round(r_squared(short_new, NEW_SECONDS, read_only, average), 3))
</script>
<script type="text/x-python" data-part="solution">
def r_squared(rows, ys, weights, average):
    ours = sum((guess(row, weights) - y) ** 2 for row, y in zip(rows, ys))
    lazy = sum((average - y) ** 2 for y in ys)        # the squared misses of always answering `average`
    return 1 - ours / lazy

average = sum(SECONDS) / len(SECONDS)                 # from the training calls
both = fit(CALLS, SECONDS)
print("both inputs:   R2 =", round(r_squared(NEW_CALLS, NEW_SECONDS, both, average), 3),
      "  typical miss", round(mse(NEW_CALLS, NEW_SECONDS, both) ** 0.5, 2), "s")

short, short_new = [r[:2] for r in CALLS], [r[:2] for r in NEW_CALLS]
read_only = fit(short, SECONDS)                       # without the tokens written
print("only the reading: R2 =", round(r_squared(short_new, NEW_SECONDS, read_only, average), 3))
</script>
<script type="text/x-python" data-part="check">
_r = r_squared([[1], [1]], [0, 4], [2], 2)
assert abs(_r) < 1e-9, f"A model that always answers the average is worth exactly 0. Yours gives {_r}. R2 is 1 minus ours divided by lazy."
assert abs(r_squared([[0], [4]], [0, 4], [1], 2) - 1) < 1e-9, "A model without misses should get 1."
_n = r_squared([[1], [1]], [0, 4], [6], 2)
assert abs(_n - (-4)) < 1e-9, f"Always answering 6 for the truths 0 and 4 has squared misses of 36 + 4 = 40 against 8 for the average: 1 - 40 / 8 = -4. Yours is {_n}. Do not cut it off at 0, and square the misses of the lazy model."
</script>
<div data-hint>The lazy model's miss for one call is <code>average - y</code>.</div>
<div data-hint><code>1 - ours / lazy</code></div>
</py-cell>

0.992 with both inputs, and a typical miss of 0.32 s. With only the tokens read it is −0.092: on new calls, worse than answering the average. It found a small pattern that was chance.

R² has a trap. It compares with the spread of your data. The same 0.3 seconds of error on calls that all take about the same time gives an R² near zero. Report the typical miss, in seconds, next to it. Why data must be kept aside at all is the subject of [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits).

### Exercise: put a price on large weights

Experiment 2 had two weights that were huge and cancelled. Add the squared weights, times a `penalty`, to what the fit must keep low. Now a huge pair is expensive, and the fit prefers small weights that do the same job. This is [[ridge regression|ridge]]. In the equations the penalty is added to the diagonal of the table: the cells where a column meets itself. The intercept is left out, since the start of a line should cost nothing.

<py-cell id="d2-ridge" title="Exercise · ridge regression" uses="line_fit">
<script type="text/x-python" data-part="starter">
def ridge(rows, ys, penalty):
    k = len(rows[0])
    table = [[sum(r[i] * r[j] for r in rows) for j in range(k)] for i in range(k)]
    right = [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(k)]
    for i in range(____, k):                          # skip column 0, the intercept
        ____                                          # the diagonal cell grows by the penalty
    return solve(table, right)

wide, wide_new = with_characters(CALLS), with_characters(NEW_CALLS, 10)
for penalty in (0, 1, 1000):
    first = ridge(wide[:20], SECONDS[:20], penalty)
    print(f"penalty {penalty:<5}", show(first), "  loss on new calls", round(mse(wide_new, NEW_SECONDS, first), 3),
          "  counter failed:", round(guess([1, 10, 4, 0], first), 1), "s")
</script>
<script type="text/x-python" data-part="solution">
def ridge(rows, ys, penalty):
    k = len(rows[0])
    table = [[sum(r[i] * r[j] for r in rows) for j in range(k)] for i in range(k)]
    right = [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(k)]
    for i in range(1, k):                             # skip column 0, the intercept
        table[i][i] += penalty                        # the diagonal cell grows by the penalty
    return solve(table, right)

wide, wide_new = with_characters(CALLS), with_characters(NEW_CALLS, 10)
for penalty in (0, 1, 1000):
    first = ridge(wide[:20], SECONDS[:20], penalty)
    print(f"penalty {penalty:<5}", show(first), "  loss on new calls", round(mse(wide_new, NEW_SECONDS, first), 3),
          "  counter failed:", round(guess([1, 10, 4, 0], first), 1), "s")
</script>
<script type="text/x-python" data-part="check">
_rows, _ys = [[1, 0], [1, 1], [1, 2]], [10, 12, 14]
_z = ridge(_rows, _ys, 0)
assert abs(_z[0] - 10) < 1e-6 and abs(_z[1] - 2) < 1e-6, f"Without a penalty this is the plain fit, 10 and 2. Yours is {_z}."
_p = ridge(_rows, _ys, 2)
assert abs(_p[1] - 1) < 1e-6, f"With a penalty of 2 the slope should shrink from 2 to 1. Yours is {round(_p[1], 3)}. Add the penalty to table[i][i], for i from 1 on. If column 0 is penalised too, the start of the line is pulled towards zero."
assert abs(_p[0] - 11) < 1e-6, f"The start should move to 11, so that the line still passes through the averages. Yours is {round(_p[0], 3)}."
</script>
<div data-hint>The diagonal cell of column <code>i</code> is <code>table[i][i]</code>.</div>
<div data-hint>Start at 1, and <code>table[i][i] += penalty</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 90" role="img" aria-label="Weights 15.8 and minus 3.6 crossed out, 0.10 and 0.35 instead">
  <text x="14" y="36" font-size="20">15.8 and −3.6</text>
  <path class="ink no" d="M8 31 L146 26"/>
  <text x="190" y="36" font-size="20">0.10 and 0.35</text>
  <path class="ink hl" d="M188 44 L322 45"/>
  <text x="14" y="78" font-size="16" class="soft">same guesses, no time bomb</text>
</svg>
</figure>

With a penalty of 1 the weights are 0.10 and 0.35. Together they still say 1.5 (0.10 + 4 × 0.35). The loss on new calls falls from 0.134 to 0.102. With the broken counter the model now says 1.7 s. That is wrong, but it is not an outage.

A penalty of 1,000 is too much: it flattens the useful weights too, and the loss on new calls rises to 1.868. Choose the penalty on kept-aside data. In networks the same idea is called weight decay: see [Dropout and weight decay](#/l/1-neural-networks/regularisation-and-dropout).

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| All guesses too low or too high by the same amount | No intercept: the column of ones is missing | The misses must add up to about 0 on the training rows |
| Good in the notebook, absurd in production | A column in another order, unit or scale | Send one training row through the service and compare |
| Weights change sign with every retraining | Collinear columns | Fit two halves of the data and compare. Drop a twin or add a penalty |
| `singular matrix`, or no single answer | A column is an exact mix of others, such as three yes/no columns that always add up to 1, next to the ones | Drop one of them |
| The disk alert never fires | The window holds the calm past | Replay the last incident with several windows |
| One row moves everything | Squared error and an [[outlier]] | List the largest misses. See [Loss](#/l/1-neural-networks/loss-functions) |

### In production

- **It is cheap enough to refit all the time.** That handles slow change. It also means that a bad hour of data becomes a bad model within the hour. Compare each new fit with the last and refuse large jumps.
- **A line has no idea of its limits.** It will predict 130 GB on a disk of 100, or a negative time. Clip the output to what is possible, and log when you did.
- **Say how sure you are.** Fit the line on many random redraws of your rows and look at how much the answer moves. A date with a range is more honest than a date.
- **Weights do not say what causes what.** In a log, long replies may go with one customer, one hour or one server. "Halve the length, save 40%" is a guess until you try it on some of the traffic.

### Harder exercises

1. Add a bootstrap to step 4: draw five readings with replacement, 200 times, fit each draw and print the range of `hours_left`. Some draws have only one distinct hour. What must `fit_line` do then?
2. Standardise the two input columns of `CALLS` and find the largest rate that still works. How many steps do you need now to match the formula to three decimals?
3. Give the line for the leaking disk a second column, `max(0, hour - 20)`. What do the weights say? How would you find the 20 without being told?

### Interview questions

**Closed form or gradient descent: when do you use which?**
The formula, or the library's version of it, when the model is linear in its weights, the loss is squared error and there are at most some thousands of columns. It has nothing to tune. Descent when the columns are too many for a table of all pairs, when the data does not fit in memory, or when the model bends.

**A weight in your model is negative, and the business says that is impossible. What do you check?**
First, whether another column carries the same information: collinear columns share an effect in a way that the noise decides. Fit on two halves and see if the sign holds. Then units and order of the columns. Then whether the data, as logged, really contains the effect.

**Your disk alert said 52 hours and the disk filled in 6. The model was "accurate". Explain.**
It was the best line for a 24-hour window in which 20 hours were calm. Low error on the past does not mean the past continues. Use a shorter window next to the long one, and replay past incidents to choose it.

**R² is 0.99. Do we ship?**
Ask on which data, against which baseline, and what the typical miss is in real units. Then look at the misses: a pattern over time or for one group of customers can hide inside 0.99.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the two ways to find the best line, and one reason why networks can use only one of them.

<div slot="answer">

A formula, from setting every slope of the loss to zero, and gradient descent. The formula exists because the model is linear in its weights and the loss is squared error. A network bends, so its "slope = 0" cannot be solved that way. With very many columns the table of all pairs is also too large.

</div>
</recall-q>
<recall-q id="r2">

Two input columns say nearly the same thing. What happens to their weights, and what is the danger?

<div slot="answer">

Only their joint effect is fixed by the data. The split is decided by noise, so the weights can become large with opposite signs and change with every fit. Normal guesses stay fine. When one of the columns breaks, the guess is absurd. Drop one, or add a penalty (ridge).

</div>
</recall-q>
<recall-q id="r3">

A disk alert fits a line through the last 24 hours. The growth became twelve times faster four hours ago. What does the alert say, and what do you change?

<div slot="answer">

Far too many hours: in the lesson 52 instead of 6, because the line averages both stories. Use a shorter window next to the long one, and choose windows by replaying past incidents.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="prometheus-query-functions,sklearn-linear-models,elements-of-statistical-learning,google-rules-of-ml"></res-list>
