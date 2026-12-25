---
id: 11-evals/just-enough-statistics
title: Just enough statistics for evals
build: The four numbers behind every honest pass rate. A mean, a variance and a standard deviation by hand, two thousand simulated evals of one system, a standard error that predicts how far they scatter, and a report line for 100 real grades.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: just-enough-statistics
sources:
  - Evan Miller, Adding Error Bars to Evals | https://arxiv.org/abs/2411.00640 | 2024-11-01
  - Anthropic, A statistical approach to model evaluations | https://www.anthropic.com/research/statistical-approach-to-model-evals | 2024-11-19
  - Python documentation, statistics | https://docs.python.org/3/library/statistics.html | opened 2026-12-26
  - Python documentation, random | https://docs.python.org/3/library/random.html | opened 2026-12-26
---

You ran an eval of 20 examples and got 80%. You change nothing, collect 20 other examples of the same kind, and get 70%. Did something break? Usually not. A pass rate moves by itself, because each set of examples is a different draw. This lesson measures how much it moves.

You need no statistics to start. You will run the same imaginary eval thousands of times and count. The formula comes second, and you will check it against the count.

### What runs on this page

- **Simulated evals.** We pick a true pass rate, and code draws passes and failures with random numbers. No model runs. In a simulation we know the truth, which is what lets us see how far a measurement lands from it.
- **One set of real grades.** They come from [Your first eval](#/l/8-building/first-eval): a small open model, SmolLM2-1.7B-Instruct, answered 100 support messages under two prompts on 25 December 2026, and a check graded every reply right or wrong. We wrote the messages, from 20 templates.

## Predict

A support bot is right on 80% of all the messages it could ever get. That is its true rate. You test it on 20 messages, drawn at random.

<predict-q id="p-exact" kind="choice">

How often does the test say exactly 16 of 20, which is 80%?

- Nearly always
- About 3 times in 4
- <span data-correct>About 1 time in 5</span>
- About 1 time in 50

<div slot="reveal">

**About 1 time in 5.** 80% is the most likely score, and still you usually get another one. In 2,000 simulated tests, 16 of 20 came up 446 times. The scores ran from 10 of 20 to a perfect 20 of 20. It was the same bot each time.

So "the score dropped from 80% to 70%" is not yet news. First you need to know what an ordinary drop looks like.

</div>
</predict-q>

## Play

This box runs evals of a system whose true rate you choose. Each run draws new examples.

1. Press **Run one eval** five times. How far apart are the lowest and the highest score?
2. Press **Run 200 more**. Look at the shape, then read the line "typical distance".
3. Change the examples per eval from 20 to 100, and run 200 again. What happened to the width? Then try 400.

<score-spread id="ss"></score-spread>

The player takes your settings and builds one score from its examples, then shows where the width comes from.

<flow-player flow="eval-scatter" input-from="#ss" title="From single grades to a scatter of scores"></flow-player>

## The idea

<catch-up id="eval-basics">

In this lesson: each example gets a grade, 1 for a pass and 0 for a fail. 16 passes in 20 examples is a pass rate of 0.8.

</catch-up>

Write a pass as 1 and a fail as 0. Then an eval is a list of ones and zeros, and four numbers describe it.

**The [[mean]] is the middle.** Add the values and divide by how many there are. For ones and zeros, that is the pass rate.

**The [[variance]] is the spread, squared.** Take each value's distance from the mean, square it, and average the squares. Squaring stops the distances above the mean from cancelling those below it.

**The [[standard deviation|standard-deviation]] is the spread.** It is the square root of the variance, which brings it back to the units you started with. Read it as "the typical distance from the mean".

Do it once by hand, on five grades: 1, 1, 1, 1, 0.

<figure class="hand-note">
<svg viewBox="0 0 460 210" role="img" aria-label="Five grades 1 1 1 1 0 have mean 0.8. Distances are 0.2 four times and minus 0.8 once. Squares are 0.04 four times and 0.64 once, adding to 0.80. Divided by five is a variance of 0.16. Its root is 0.4.">
  <text x="12" y="30" font-size="19">grades      1    1    1    1    0</text>
  <text x="330" y="30" font-size="18">mean 0.8</text>
  <text x="12" y="66" font-size="19">distance   .2   .2   .2   .2   −.8</text>
  <text x="12" y="102" font-size="19">squared    .04  .04  .04  .04  .64</text>
  <path class="ink" d="M10 114 Q160 119 326 113"/>
  <text x="12" y="142" font-size="19">add: 0.80    ÷ 5 = 0.16</text>
  <text x="250" y="142" font-size="17" class="soft">the variance</text>
  <text x="12" y="178" font-size="19">square root: 0.4</text>
  <path class="ink hl" d="M10 186 Q80 192 158 185"/>
  <text x="180" y="178" font-size="17" class="soft">the standard deviation</text>
  <text x="12" y="204" font-size="15" class="soft">short cut for 1s and 0s: 0.8 × 0.2 = 0.16</text>
</svg>
</figure>

<predict-q id="p-half" kind="number" answer="0.25" accept="0.25|.25|25%" tolerance="0.001">

The short cut says that for ones and zeros, variance = p × (1 − p), where p is the pass rate. What is the variance when p is 0.5?

<div slot="reveal">

**0.25**, the largest it can be. Its root is 0.5. A system that is right half the time is the least predictable, one grade at a time. At 100% every grade is the same and the variance is 0.

</div>
</predict-q>

Those three describe single grades. You report a score, which is an average of many grades. Averages wobble less than single grades, because lucky and unlucky examples partly cancel.

**The [[standard error|standard-error]] is the standard deviation of the score itself**: the typical distance between a measured pass rate and the true one. To get it, divide the spread of one grade by the square root of the number of examples.

$$\text{standard error} = \frac{\sqrt{p \times (1-p)}}{\sqrt{n}}$$

For p = 0.8 and n = 100: 0.4 ÷ 10 = 0.04. That is 4 [[percentage points|percentage-point]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="Two spreads that people mix up. Standard deviation is the spread of single grades and stays the same with more examples. Standard error is the spread of whole scores and shrinks with the square root of n.">
  <text x="12" y="30" font-size="19">standard deviation</text>
  <text x="26" y="54" font-size="16" class="soft">spread of single grades</text>
  <text x="26" y="76" font-size="16" class="soft">more examples: stays</text>
  <text x="12" y="118" font-size="19">standard error</text>
  <path class="ink hl" d="M10 126 Q70 131 136 125"/>
  <text x="26" y="150" font-size="16" class="soft">spread of whole scores</text>
  <text x="26" y="172" font-size="16" class="soft">more examples: shrinks</text>
  <text x="26" y="194" font-size="16" class="soft">4 × examples, half the error</text>
</svg>
</figure>

If you know load tests, compare it with latency. The standard deviation is how much single requests differ, and no amount of traffic changes it. The standard error is how far your measured average may be from the real one, and more requests do shrink it. The comparison stops at the shape: latencies have long tails, and grades here can only be 0 or 1.

## Code along

Four steps. Replace each `____` and press **Run**. `bars` is already loaded and prints counts as rows of blocks. `GRADES_A` and `GRADES_B` hold the 100 real grades for each prompt.

### Step 1: mean, variance, standard deviation

<py-cell id="s1-spread" title="Step 1 · the middle and the spread" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import math

def mean(values):
    return ____                                  # add them up, divide by how many

def variance(values):
    m = mean(values)
    return sum(____ for v in values) / len(values)     # the squared distance of v from m

def sd(values):
    return math.sqrt(variance(values))

grades = [1, 1, 1, 1, 0]
print("mean     ", mean(grades))
print("variance ", round(variance(grades), 4))
print("sd       ", round(sd(grades), 4))
print("p(1 - p) ", round(mean(grades) * (1 - mean(grades)), 4))
</script>
<script type="text/x-python" data-part="solution">
import math

def mean(values):
    return sum(values) / len(values)             # add them up, divide by how many

def variance(values):
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / len(values)     # the squared distance of v from m

def sd(values):
    return math.sqrt(variance(values))

grades = [1, 1, 1, 1, 0]
print("mean     ", mean(grades))
print("variance ", round(variance(grades), 4))
print("sd       ", round(sd(grades), 4))
print("p(1 - p) ", round(mean(grades) * (1 - mean(grades)), 4))
</script>
<script type="text/x-python" data-part="check">
_m = mean([1, 1, 1, 1, 0])
assert abs(_m - 0.8) < 1e-9, f"The mean of 1, 1, 1, 1, 0 is 4 divided by 5, so 0.8. Yours is {_m}. Use sum(values) / len(values)."
_v = variance([1, 1, 1, 1, 0])
assert abs(_v) > 1e-9, "Your variance is 0. The plain distances v - m cancel: four times +0.2 and once -0.8. Square each one: (v - m) ** 2."
assert abs(_v - 0.32) > 1e-9, "Your variance is 0.32. That is the average of the distances without their signs, abs(v - m). The variance squares them: (v - m) ** 2."
assert abs(_v - 0.16) < 1e-9, f"The variance of these five grades is 0.16, as in the hand note. Yours is {_v}. Each term is (v - m) ** 2."
assert abs(variance([2, 4, 6]) - 8 / 3) < 1e-9, f"It should work for any numbers, not only 0 and 1. For 2, 4, 6 the variance is 8 / 3. Yours is {variance([2, 4, 6])}."
</script>
<div data-hint>The mean is <code>sum(values) / len(values)</code>.</div>
<div data-hint>The distance of one value from the mean is <code>v - m</code>. Square it with <code>** 2</code>, and keep the brackets: <code>(v - m) ** 2</code>. A <code>ValueError</code> from <code>math.sqrt</code> means you did not square: the plain distances cancel to 0, or to a hair below it.</div>
</py-cell>

The last two lines agree with the hand note.

### Step 2: run the same eval 2,000 times

Now make evals. `rng.random()` gives a number between 0 and 1, evenly spread. It is below 0.8 in 80% of the draws, so "is it below p?" is one example that passes with chance p. The [[seed]] makes your numbers the same as ours.

<py-cell id="s2-simulate" title="Step 2 · one system, 2,000 evals" uses="eval_stats" needs="s1-spread">
<script type="text/x-python" data-part="starter">
import random

def eval_once(p, n, rng):
    """One imaginary eval: n examples, each passes with chance p. Returns the number of passes."""
    return sum(____ for _ in range(n))           # True counts as 1

def many_evals(p, n, runs=2000, seed=0):
    rng = random.Random(seed)
    return [____ for _ in range(runs)]           # one count per eval

counts = many_evals(0.8, 20)
print("the first ten evals:", counts[:10])
bars(counts, 20)
print("mean score:", round(mean(counts) / 20, 3))
</script>
<script type="text/x-python" data-part="solution">
import random

def eval_once(p, n, rng):
    """One imaginary eval: n examples, each passes with chance p. Returns the number of passes."""
    return sum(rng.random() < p for _ in range(n))           # True counts as 1

def many_evals(p, n, runs=2000, seed=0):
    rng = random.Random(seed)
    return [eval_once(p, n, rng) for _ in range(runs)]       # one count per eval

counts = many_evals(0.8, 20)
print("the first ten evals:", counts[:10])
bars(counts, 20)
print("mean score:", round(mean(counts) / 20, 3))
</script>
<script type="text/x-python" data-part="check">
_c = many_evals(0.8, 20, runs=500, seed=3)
assert len(_c) == 500, f"many_evals(..., runs=500) should return 500 counts. You returned {len(_c)}."
assert all(0 <= k <= 20 for k in _c), "Each entry is a number of passes, from 0 to 20. Call eval_once(p, n, rng) for each run."
assert len(set(_c)) > 1, "All 500 evals gave the same count. Draw a new random number for every example: rng.random() < p."
_m = sum(_c) / 500 / 20
assert abs(_m - 0.2) > 0.05, "The scores centre on 20%, the failure rate. The comparison is the wrong way round: an example passes when rng.random() < p."
assert abs(_m - 0.5) > 0.05, "The scores centre on 50%. Compare with p, not with 0.5: rng.random() < p."
assert abs(_m - 0.8) < 0.02, f"With a true rate of 0.8 the scores should centre on 0.8. Yours centre on {_m:.2f}. Each example passes when rng.random() < p."
assert many_evals(0.8, 20)[:4] == [14, 14, 15, 15], f"With seed 0 the first four evals should be 14, 14, 15, 15. Yours are {many_evals(0.8, 20)[:4]}. Draw one number per example, and pass the same rng to every eval."
</script>
<div data-hint>One example passes when <code>rng.random() &lt; p</code>. Python adds True as 1 and False as 0.</div>
<div data-hint>Each entry of the list is one eval: <code>eval_once(p, n, rng)</code>.</div>
</py-cell>

The first two evals say 70%. Nothing is wrong with the system: its true rate is 80% in every row. This pattern, how many of n independent tries succeed, is called a [[binomial distribution|binomial-distribution]]. You made one by counting.

Notice the mean score, 0.801. Single scores miss, but they do not lean to one side.

### Step 3: predict the scatter

Write the formula, then test it against evals you simulate. If the formula is right, both columns agree.

<py-cell id="s3-se" title="Step 3 · the formula against the count" uses="eval_stats" needs="s1-spread,s2-simulate">
<script type="text/x-python" data-part="starter">
import math

def standard_error(p, n):
    one_grade = ____                 # the standard deviation of a single 1-or-0 grade
    return one_grade / ____          # averaging n of them shrinks it

print(" n    counted   formula")
for n in (20, 80, 320):
    scores = [k / n for k in many_evals(0.8, n)]
    print(f"{n:3d}   {sd(scores):.4f}    {standard_error(0.8, n):.4f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def standard_error(p, n):
    one_grade = math.sqrt(p * (1 - p))      # the standard deviation of a single 1-or-0 grade
    return one_grade / math.sqrt(n)         # averaging n of them shrinks it

print(" n    counted   formula")
for n in (20, 80, 320):
    scores = [k / n for k in many_evals(0.8, n)]
    print(f"{n:3d}   {sd(scores):.4f}    {standard_error(0.8, n):.4f}")
</script>
<script type="text/x-python" data-part="check">
_s = standard_error(0.8, 100)
assert abs(_s - 0.004) > 1e-6, "You divided by n. Dividing by 100 says that 100 examples are 100 times as precise as one. The counted column disagrees. Divide by math.sqrt(n)."
assert abs(_s - 0.016) > 1e-6, "You used the variance, p * (1 - p). The standard deviation is its square root: math.sqrt(p * (1 - p))."
assert abs(_s - 0.04) < 1e-9, f"For p = 0.8 and n = 100 the standard error is 0.4 / 10 = 0.04. Yours is {_s}."
assert abs(standard_error(0.5, 25) - 0.1) < 1e-9, f"For p = 0.5 and n = 25 it is 0.5 / 5 = 0.1. Yours is {standard_error(0.5, 25)}. Use p and n, not fixed numbers."
</script>
<div data-hint>The variance of one grade is <code>p * (1 - p)</code>. Its standard deviation is the square root of that.</div>
<div data-hint>Divide by the square root of the number of examples: <code>math.sqrt(n)</code>.</div>
</py-cell>

The counted column needed 2,000 evals. The formula needed one line. Each row has four times as many examples as the one above, and half the scatter. That is the price list: **half the error costs four times the examples.**

One more count from the same simulation. With p = 0.8 and n = 20, about 96 scores in 100 landed within two standard errors of the truth. For n = 100, about 97 in 100. So "two standard errors" is a useful mark for "ordinary".

### Step 4: report real grades

In real life you do not know p. You put the measured rate in its place. That gives an estimate of the standard error, and it is good enough when you have plenty of both passes and failures.

<py-cell id="s4-report" title="Step 4 · a pass rate with its error" uses="eval_stats" needs="s1-spread,s3-se">
<script type="text/x-python" data-part="starter">
def report(name, grades):
    n = len(grades)
    rate = mean(grades)
    se = ____                              # the standard error, from the measured rate
    low, high = ____, ____                 # two standard errors either side
    print(f"{name}: {rate:.0%} (standard error {100 * se:.1f} points, n = {n}), ordinary range {low:.0%} to {high:.0%}")
    return {"n": n, "rate": rate, "se": se, "low": low, "high": high}

report("A, first 20", GRADES_A[:20])
report("A, all 100 ", GRADES_A)
report("B, all 100 ", GRADES_B)
</script>
<script type="text/x-python" data-part="solution">
def report(name, grades):
    n = len(grades)
    rate = mean(grades)
    se = standard_error(rate, n)                       # the standard error, from the measured rate
    low, high = rate - 2 * se, rate + 2 * se           # two standard errors either side
    print(f"{name}: {rate:.0%} (standard error {100 * se:.1f} points, n = {n}), ordinary range {low:.0%} to {high:.0%}")
    return {"n": n, "rate": rate, "se": se, "low": low, "high": high}

report("A, first 20", GRADES_A[:20])
report("A, all 100 ", GRADES_A)
report("B, all 100 ", GRADES_B)
</script>
<script type="text/x-python" data-part="check">
_r = report("check: 80 of 100", [1] * 80 + [0] * 20)
assert isinstance(_r, dict), "report should still return the dictionary. Leave the last line of the function as it was."
assert abs(_r["se"] - 0.4) > 1e-6, "se is 0.4, the standard deviation of one grade. The error of the whole score is smaller: standard_error(rate, n)."
assert abs(_r["se"] - 0.04) < 1e-9, f"For 80 passes in 100 the standard error is 0.04. Yours is {_r['se']}. Call standard_error(rate, n)."
assert abs(_r["low"] - 0.76) > 1e-6, "You went one standard error down. Go two: rate - 2 * se."
assert abs(_r["low"] - 0.72) < 1e-9 and abs(_r["high"] - 0.88) < 1e-9, f"80% with an error of 4 points runs from 72% to 88%. Yours runs from {_r['low']:.2f} to {_r['high']:.2f}. Use rate - 2 * se and rate + 2 * se."
</script>
<div data-hint>You wrote the function in step 3: <code>standard_error(rate, n)</code>.</div>
<div data-hint><code>low, high = rate - 2 * se, rate + 2 * se</code></div>
</py-cell>

Twenty messages put prompt A anywhere from 2% to 38%. A hundred put it from 15% to 33%. Same model, same prompt, and a far more useful sentence.

Prompt B's range, 23% to 41%, overlaps A's. Do not decide from that. Both prompts answered the same 100 messages, and a comparison should use that. [Is B really better than A?](#/l/11-evals/comparing-two-versions) does it.

## Break it

<break-it id="b1">

**Experiment 1: get more examples for free.** A teammate wants a smaller error. They copy the 100 messages ten times and report on 1,000 rows. The model here gives the same reply to the same message every time.

<predict-q id="b1-p" kind="choice">

What does the formula report for prompt A on the 1,000 rows, where it said 4.3 points on 100?

- Still 4.3 points
- <span data-correct>About 1.4 points</span>
- It raises an error
- Exactly 0

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same rows, ten times" uses="eval_stats">
<script type="text/x-python" data-part="starter">
rows = GRADES_A * 10
message = list(range(100)) * 10            # which message each row is a copy of

for name, grades in [("100 messages", GRADES_A), ("1,000 rows  ", rows)]:
    p = mean(grades)
    print(name, f" rate {p:.0%}   formula says {100 * standard_error(p, len(grades)):.2f} points")

print(f"counting messages, not rows:     {100 * family_error(rows, message):.2f} points")
</script>
</py-cell>

<div slot="why">

**About 1.4 points**, three times as sure, from no new information. The formula knows only n. It trusts you that every row is a separate, independent draw, and copies are not. The last line of the cell counts each message once, and gets 4.3 points again.

Nobody copies rows on purpose, but close cousins arrive all the time: twenty questions about one document, fifty tickets from one customer, one template with the names changed. Count the things that were drawn independently. `family_error` does that, and Go deeper builds it. Our own 100 messages come from 20 templates, so 4.3 is too small as well: there you find out by how much.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a perfect score.** Your eval says 20 of 20.

<predict-q id="b2-p" kind="number" answer="0" tolerance="0.0001">

What does the formula give as the standard error, in points?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · 20 of 20" uses="eval_stats">
<script type="text/x-python" data-part="starter">
print("formula, 20 of 20:", standard_error(1.0, 20))

for truth in (0.99, 0.95, 0.90, 0.80):
    counts = many_evals(truth, 20)
    print(f"true rate {truth:.0%}: a perfect 20 of 20 in {counts.count(20) / len(counts):.1%} of evals")
</script>
</py-cell>

<div slot="why">

**Zero.** With no failures, p × (1 − p) is 1 × 0. The formula claims the score cannot be off at all. The simulation disagrees: a system that fails 1 message in 20 gets a perfect score in about 37% of evals, and one that fails 1 in 10 in about 12%.

The weak step is putting the measured rate in the place of the true one. Near 0% and 100%, or with few examples, that is a poor stand-in. [Sample size and confidence intervals](#/l/11-evals/sample-size-and-confidence) builds a range that survives 20 of 20.

</div>
</break-it>

## In real models

What lasts, from the paper this lesson follows and from what you just counted:

- **A benchmark score is a measurement on a sample.** Miller's paper asks you to treat the questions as "drawn at random from a (hypothetical, infinite, unseen) super-population of questions". The skill you want is the average over all of them. The score is an estimate of it.
- **Report three numbers, not one.** The paper suggests giving the number of questions, the score, and the standard error in brackets beneath the score. Its example table (fictional models) shows 83.6% (3.2%) on 164 questions and 65.5% (0.7%) on 5,000.
- **The error of a 1-or-0 score is the formula you wrote.** It is equation 2 of the paper.
- **Related questions make the plain formula too confident.** The paper reports real numbers for a reading benchmark, DROP, which asks many questions about each passage: a plain standard error of 0.44, and 1.34 when questions about one passage are counted together. That is 3 times as large.

<predict-q id="m-164" kind="number" answer="2.9" tolerance="0.15">

A model card says 83.6% on 164 questions and gives no error. Each question is pass or fail. What is the standard error, in points? Use a calculator or any cell above.

<div slot="reveal">

**About 2.9 points.** √(0.836 × 0.164) = 0.370, and √164 = 12.8. So two standard errors are nearly 6 points each way, and a rival at 86% is inside. The paper prints 3.2% beside this score. Its models and numbers are fictional, and it does not say how the 3.2 was made.

</div>
</predict-q>

When a published table gives the number of questions, you can do this to any score in it. It takes ten seconds and removes many arguments.

## Go deeper

### Why p × (1 − p)

Take n grades with pass rate p. A share p of them are ones, at a distance of 1 − p from the mean. A share 1 − p are zeros, at a distance of p. The average squared distance is

```
p × (1 − p)²  +  (1 − p) × p²
= p × (1 − p) × [ (1 − p) + p ]
= p × (1 − p)
```

Check with p = 0.8: 0.8 × 0.04 + 0.2 × 0.64 = 0.032 + 0.128 = 0.16.

### Why the square root of n

Two facts are enough.

1. **For independent draws, variances add.** One grade has variance p(1 − p). The number of passes in n grades has variance n × p(1 − p). Independent means that one result tells you nothing about the next.
2. **Dividing by n divides the standard deviation by n.** The count's standard deviation is √(n × p(1 − p)). The score is the count divided by n.

```
√(n × p(1 − p)) ÷ n  =  √(p(1 − p)) ÷ √n
```

The number of lucky passes does grow with n, but only as √n. The total grows as n. So the lucky part becomes a smaller share.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="For p 0.8. With 100 examples the count wobbles by 4, which is 4 points. With 10000 examples the count wobbles by 40, which is 0.4 points. The wobble in passes grows, the wobble in points shrinks.">
  <text x="12" y="30" font-size="18" class="soft">true rate 80%</text>
  <text x="12" y="66" font-size="20">n = 100       80 ± 4 passes</text>
  <text x="312" y="66" font-size="20">± 4 points</text>
  <text x="12" y="102" font-size="20">n = 10,000   8,000 ± 40 passes</text>
  <text x="312" y="102" font-size="20">± 0.4 points</text>
  <path class="ink hl" d="M310 110 Q360 115 414 109"/>
  <text x="12" y="146" font-size="17" class="soft">the wobble grows in passes and shrinks in points</text>
</svg>
</figure>

### Exercise: the exact chance, without simulating

The simulation said 16 of 20 comes up about 22% of the time. You can also count the ways. One particular order, such as 16 passes and then 4 failures, has chance p^16 × (1 − p)^4. Many orders give 16 passes, and `math.comb(20, 16)` counts them: 4,845.

<py-cell id="d1-exact" title="Exercise · the binomial formula" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import math

def chance_of(k, n, p):
    """The chance of exactly k passes in n independent examples with true rate p."""
    ways = math.comb(n, k)
    one_order = ____                      # the chance of one particular order of k passes and n - k failures
    return ways * one_order

print("exactly 16 of 20:", round(chance_of(16, 20, 0.8), 4))
print("20 of 20        :", round(chance_of(20, 20, 0.8), 4))
at_most_14 = ____                         # add up the chances of 0, 1, 2 ... 14 passes
print("14 or fewer     :", round(at_most_14, 4))
</script>
<script type="text/x-python" data-part="solution">
import math

def chance_of(k, n, p):
    """The chance of exactly k passes in n independent examples with true rate p."""
    ways = math.comb(n, k)
    one_order = p ** k * (1 - p) ** (n - k)      # the chance of one particular order of k passes and n - k failures
    return ways * one_order

print("exactly 16 of 20:", round(chance_of(16, 20, 0.8), 4))
print("20 of 20        :", round(chance_of(20, 20, 0.8), 4))
at_most_14 = sum(chance_of(k, 20, 0.8) for k in range(15))      # add up the chances of 0, 1, 2 ... 14 passes
print("14 or fewer     :", round(at_most_14, 4))
</script>
<script type="text/x-python" data-part="check">
_x = chance_of(16, 20, 0.8)
assert _x <= 1, f"A chance cannot be above 1, and yours is {_x}. Did you leave out the failures? One order needs both parts: p ** k * (1 - p) ** (n - k)."
assert abs(_x - 0.2182) < 0.0001, f"Exactly 16 of 20 at p = 0.8 has chance 0.2182. Yours is {_x:.4f}. One order: p ** k * (1 - p) ** (n - k)."
assert abs(sum(chance_of(k, 20, 0.8) for k in range(21)) - 1) < 1e-9, "The chances of 0 to 20 passes should add up to 1."
assert abs(at_most_14 - 0.0867) > 0.0005, "Your sum stops at 13. range(14) ends before 14, so use range(15)."
assert abs(at_most_14 - 0.1958) < 0.0001, f"14 or fewer has chance 0.1958. Yours is {at_most_14:.4f}. Sum chance_of(k, 20, 0.8) for k in range(15)."
</script>
<div data-hint>Independent chances multiply: k passes give <code>p ** k</code>, and n − k failures give <code>(1 - p) ** (n - k)</code>.</div>
<div data-hint><code>sum(chance_of(k, 20, 0.8) for k in range(15))</code> covers 0 to 14.</div>
</py-cell>

About 1 eval in 5 of a true 80% system scores 70% or lower. If an alert fires at "below 75%" on 20 examples, this is how often it wakes someone for nothing. Use the formula when it exists. Use simulation when the question gets odd, such as "the chance that two of my five slices drop at once". Simulation needs no new maths for that.

### Why "two standard errors"

Averages of many independent draws pile up in a bell shape for most kinds of single draw, ones and zeros included. That result is the central limit theorem. In an exact bell curve 95% of the area lies within 1.96 standard deviations of the middle, and people round 1.96 to 2. It is a convention and not a law of nature.

For pass rates the bell is an approximation. These are exact shares of scores that land within two standard errors of the true rate:

| True rate | n = 10 | n = 20 | n = 100 | n = 1,000 |
|---|---|---|---|---|
| 50% | 97.9% | 95.9% | 96.5% | 95.4% |
| 80% | 96.7% | 95.6% | 96.7% | 95.6% |
| 95% | 91.4% | 92.5% | 96.6% | 95.0% |

The bumps come from counting: with 10 examples only 11 scores exist. This table uses the true rate inside the formula. With the measured rate, as in step 4, small sets near 100% do much worse, and the next lesson measures that.

### Dividing by n or by n − 1

Python's `statistics` module has two functions. `pstdev` divides by n, as you did. `stdev` divides by n − 1, and the documentation of its partner `variance`, which also divides by n − 1, says to use it "when your data is a sample from a population".

The reason: you measured distances from the mean of your own few values, and that mean sits closer to them than the true mean does. So the spread comes out a little small. In 4,000 simulated evals of 5 examples at p = 0.8, the variance with n averaged 0.128, and with n − 1 it averaged 0.161. The truth is 0.16.

For 100 grades it hardly matters: prompt A's standard error is 4.27 points with n and 4.29 with n − 1. The paper uses n − 1 for general scores and the plain p(1 − p) for ones and zeros. Use `stdev` for scores such as 1 to 5 ratings, and do not lose time over it.

### Exercise: when examples come in families

Our 100 messages come from 20 templates, five from each. If the model finds one template hard, all five fail together. Then we have fewer than 100 independent facts.

The repair is to add up within each family before squaring. If the errors in a family point the same way, they pile up. If they are unrelated, they cancel, and you get about the plain answer.

<py-cell id="d2-family" title="Exercise · the standard error by family" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import math

def family_error(grades, family):
    m, n = mean(grades), len(grades)
    totals = {}
    for grade, name in zip(grades, family):
        totals[name] = totals.get(name, 0) + ____       # this grade's distance from the mean, sign kept
    return math.sqrt(sum(____ for t in totals.values())) / n

for prompt, grades in [("A", GRADES_A), ("B", GRADES_B)]:
    plain_error = standard_error(mean(grades), 100)
    by_family = family_error(grades, FAMILY)
    print(f"{prompt}: plain {100 * plain_error:.1f} points, by template {100 * by_family:.1f} points, ratio {by_family / plain_error:.2f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def family_error(grades, family):
    m, n = mean(grades), len(grades)
    totals = {}
    for grade, name in zip(grades, family):
        totals[name] = totals.get(name, 0) + (grade - m)       # this grade's distance from the mean, sign kept
    return math.sqrt(sum(t ** 2 for t in totals.values())) / n

for prompt, grades in [("A", GRADES_A), ("B", GRADES_B)]:
    plain_error = standard_error(mean(grades), 100)
    by_family = family_error(grades, FAMILY)
    print(f"{prompt}: plain {100 * plain_error:.1f} points, by template {100 * by_family:.1f} points, ratio {by_family / plain_error:.2f}")
</script>
<script type="text/x-python" data-part="check">
_alone = family_error(GRADES_A, list(range(100)))
assert abs(_alone - standard_error(0.24, 100)) < 1e-9, f"When every message is its own family, the answer must equal the plain standard error, 0.0427. Yours is {_alone:.4f}. Add grade - m, then sum t ** 2."
_f = family_error(GRADES_A, FAMILY)
assert abs(_f - 0.0427) > 0.0005, "The families changed nothing. Square the total of each family, not each single distance: add grade - m inside the loop and square afterwards."
assert abs(_f - 0.0610) < 0.0001, f"For prompt A by template the error is 0.0610. Yours is {_f:.4f}."
</script>
<div data-hint>Inside the loop add the signed distance <code>(grade - m)</code>. Do not square yet.</div>
<div data-hint>Square each family's total: <code>t ** 2</code>.</div>
</py-cell>

The honest error for prompt A is 6.1 points, not 4.3. For B it is 7.7, not 4.7. That is equation 4 of Miller's paper, written another way. With only 20 families it is itself a rough estimate, so read it as "clearly larger", not to the decimal.

How do you know your families? Ask what was drawn at random. Documents, then questions about them: the family is the document. Customers, then their tickets: the customer. One text in ten languages: the text.

### What the standard error does not cover

It covers one thing: the luck of which examples you drew. It says nothing about these.

| Problem | Why the error bar misses it |
|---|---|
| Your examples are not like real traffic | It measures distance to the average over the pool you drew from, not to production |
| The check is wrong | A strict check fails good answers in every draw. The score is steady and wrong |
| The model answers differently each time | That variation is inside the scatter of the total, but one run cannot show which part it is. [Repeated runs](#/l/11-evals/repeated-runs) separates it |
| You tuned the prompt on these examples | The set is no longer a fresh draw for that prompt |
| The vendor changed the model | Next month's score measures another system |

A tiny standard error on an unrepresentative set is a precise answer to the wrong question.

### Scores that are not 1 or 0

For a 1 to 5 rating or a response time, nothing changes except the first factor: standard error = standard deviation of the values ÷ √n. Take the standard deviation from the data, because p(1 − p) holds only for ones and zeros. A strongly skewed value, such as latency, needs more examples before the bell shape is a good guide, and its mean may be the wrong summary anyway. [Measuring latency](#/l/12-production/measuring-latency) uses percentiles for that reason.

### Common bugs, and how to find them

| Symptom | Likely cause | Look at |
|---|---|---|
| The error is ten times too small | Divided by n, not √n | Simulate the same p and n, and compare |
| The error does not shrink with more data | You printed the standard deviation | Is there a √n in the code? |
| The error is 0 | Every grade is the same | Report the count, and use an interval from the next lesson |
| A simulation gives the same scores every time | A new `Random(seed)` inside the loop | Create it once, outside |
| An error bar in points looks like 0.04 | Shares and points mixed | Pick one unit and name it in the label |
| Error of 0.5 points on "10,000 examples" from 40 documents | Families ignored | Count the documents |

The second and first rows are caught by one test: assert that your function returns 0.04 for p = 0.8 and n = 100.

### In production

- **Print n and the standard error next to every pass rate**, in the pull request comment and on the dashboard. It costs one line, and it stops arguments about 2 points.
- **Set alert limits from the scatter.** On a daily sample of 100 at a true 80%, a day at 75% is ordinary. Decide how many false alarms a week you accept, then place the limit with `chance_of`. This is the same judgement as an error-rate alert on a low-traffic service.
- **Many slices mean many chances for bad luck.** Watch 20 slices, and on an ordinary day you expect about one outside two standard errors. Look for the same slice twice.
- **Spend by the square root.** From 100 to 400 examples removes half the error. From 400 to 1,600 removes half of what is left, for four times the price again. Somewhere there, better examples or a better check are the better buy.

### Harder exercises

1. Simulate a daily eval of 50 messages at a true rate of 90%, for 365 days. On how many days is the score 80% or lower? Compare with a sum over `chance_of`.
2. Build a simulation with families: 20 templates, each with its own true rate drawn between 0 and 1, and five messages from each. Compare the counted scatter of the score with `standard_error` and with `family_error`.
3. A score is the average of two halves, 50 easy messages (true rate 95%) and 50 hard ones (true rate 45%). Is its standard error larger or smaller than for 100 messages at 70%? Work it out by adding variances, then simulate.

For the third: the variances are 0.0475 and 0.2475. The average is 0.1475, so the error is √(0.1475 ÷ 100) = 3.8 points, against 4.6 for the plain mix. Fixing how many examples come from each group removes the luck of the mix.

### Interview questions

**What is the difference between standard deviation and standard error?**
The standard deviation is the spread of single values. The standard error is the spread of an estimate, such as a mean, over repeated samples. The first stays about the same when I collect more. The second shrinks with √n.

**Our eval has 200 examples and scores 90%. How sure are you?**
The standard error is √(0.9 × 0.1 ÷ 200) = 2.1 points, so roughly 86% to 94%, if the 200 were drawn independently from traffic like ours. Then I ask how they were chosen, and whether several come from one document or customer.

**How would you halve the error bar?**
Four times the independent examples. Or keep the number and reduce other variation: fix the mix of groups, average repeated answers to one question when answers vary, and when comparing two versions use the same examples for both.

**Yesterday 82%, today 77%, 100 examples each. Do you roll back?**
Not on that alone. One score at 80% has an error of 4 points. The difference of two separate scores has a larger one, about 5.7, because variances add. A drop of 5 is ordinary. I read today's failures and look for one new kind, which tells me more than the number.

**When does the formula mislead?**
At 0% or 100%, where it gives 0. With few examples. With families of related examples. And whenever the set does not look like real traffic, which no formula can see.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A system is truly right 80% of the time and you test it on 100 examples. Compute the standard error by hand, and say what it means in one sentence.

<div slot="answer">

√(0.8 × 0.2) = 0.4, divided by √100 = 10, is 0.04, or 4 points. It is the typical distance between the score of one such test and the true 80%. About 95 in 100 tests land within two of them, from 72% to 88%.

</div>
</recall-q>
<recall-q id="r2">

You want half the error. How many more examples do you need, and why does copying your rows not count?

<div slot="answer">

Four times as many, because the error shrinks with the square root of n. The formula assumes independent draws. A copy, or a close cousin from the same document, customer or template, brings little or no new information, so the formula reports an error that is too small.

</div>
</recall-q>
<recall-q id="r3">

Your eval scores 20 of 20. What does the formula say, and what is true?

<div slot="answer">

It says the standard error is 0, because p × (1 − p) is 0. In the simulation, a system that is right 95% of the time scored 20 of 20 in about 37% of evals. A perfect small eval does not show a perfect system.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="miller-error-bars,anthropic-statistical-approach-evals,python-statistics-module,python-random-module"></res-list>
