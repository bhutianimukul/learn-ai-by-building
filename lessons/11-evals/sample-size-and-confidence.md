---
id: 11-evals/sample-size-and-confidence
title: Trusting the number 1: sample size and confidence intervals
build: A range you can defend around any pass rate, and the number of examples to collect. A bootstrap of 100 real grades, a Wilson interval found by trying every true rate, the same interval as a formula, and a planner that says what a 5-point change costs.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: sample-size-and-confidence
sources:
  - Evan Miller, Adding Error Bars to Evals | https://arxiv.org/abs/2411.00640 | 2024-11-01
  - Brown, Cai and DasGupta, Interval Estimation for a Binomial Proportion (abstract) | https://repository.upenn.edu/handle/20.500.14332/47517 | 2001
  - NIST/SEMATECH e-Handbook of Statistical Methods, 7.2.4.1 Confidence intervals | https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm | opened 2026-12-26
  - statsmodels, proportion_confint | https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.proportion_confint.html | opened 2026-12-26
  - Python documentation, random | https://docs.python.org/3/library/random.html | opened 2026-12-26
---

"The new version passes 14 of 20." Two questions decide what that is worth. Which true rates could have produced it? And how many examples would answer the question you really have? This lesson builds an honest range around a pass rate, in two ways, and then turns the range around to plan the size of an eval.

It uses one idea from [Just enough statistics](#/l/11-evals/just-enough-statistics): a pass rate moves from one set of examples to the next, and the [[standard error|standard-error]], √(p × (1 − p) ÷ n), is its typical distance from the true rate p.

### What runs on this page

- **Real grades.** `GRADES_A` holds 100 ones and zeros: the check from [Your first eval](#/l/8-building/first-eval), applied to a recording of SmolLM2-1.7B-Instruct under prompt A. It passed 24.
- **Simulations and formulas.** For the rest we choose a true rate, so we can see whether a range catches it. No model runs on this page.

## Predict

An eval passes 14 of 20, which is 70%.

<predict-q id="p-range" kind="choice">

Which range of true rates should you report, if you want to be right about 95 times in 100?

- 68% to 72%
- 65% to 75%
- 60% to 80%
- <span data-correct>48% to 85%</span>

<div slot="reveal">

**48% to 85%.** A system that is right half the time could have scored this. So could one that is right five times in six. Twenty examples can tell you that something is not terrible, and little more.

You will get this range twice: by trying every possible truth, and by a formula.

</div>
</predict-q>

## Play

The upper part takes one result and draws three ranges around it. The lower part tests the methods: it picks a truth, runs many evals, and counts how often each range contains that truth.

1. Set the result to **20 of 20**. Two of the three ranges have no width at all. Which one still admits doubt?
2. Below, keep 20 examples and set the true rate to 95%. Press **Draw 100 evals** five times. Each range claims 95 in 100. Which one keeps its promise better?
3. Now set the examples to 400, with 280 passes, and draw again. What happened to the three ranges, and to the gap between the methods?

<interval-lab id="il"></interval-lab>

The player takes your result and tries out truths one at a time. That search is the whole idea.

<flow-player flow="try-every-truth" input-from="#il" title="Which true rates fit this result?"></flow-player>

## The idea

A **[[confidence interval|confidence-interval]]** is a range around a measured number, made by a method that catches the true value in a stated share of cases. For a 95% interval, that share is 95 in 100 evals. There are two ways to make one, and both begin with a simulation.

**Way 1: redraw your own sample.** You cannot collect a thousand more eval sets. But your 100 grades are your best picture of the world. So draw 100 grades from them at random, putting each one back, and compute the pass rate. Do it 2,000 times and look at the scatter. This is the [[bootstrap]].

**Way 2: try every truth.** Suppose the true rate were 40%. Would 14 of 20 be an ordinary result? If yes, 40% stays on the list. If no, cross it out. Try all rates from 0% to 100%. What is left is the interval. This one is named after Wilson, who published it in 1927: the [[Wilson interval|wilson-interval]].

<figure class="hand-note">
<svg viewBox="0 0 460 230" role="img" aria-label="The Wilson search. The result is 70 percent. If the truth were 40 percent, ordinary results run from 19 to 61 percent, and 70 is outside, so 40 is crossed out. If the truth were 60 percent, ordinary results run from 39 to 81 percent, and 70 is inside, so 60 stays.">
  <text x="12" y="28" font-size="19">my result: 14 of 20 = 70%</text>
  <path class="ink hl" d="M322 40 L322 200"/>
  <text x="330" y="54" font-size="16" class="soft">70%</text>
  <text x="12" y="96" font-size="18">truth 40%?</text>
  <path class="ink" d="M130 90 L282 90 M130 82 L130 98 M282 82 L282 98"/>
  <text x="126" y="122" font-size="15" class="soft">ordinary: 19% to 61%</text>
  <text x="350" y="96" font-size="18">out</text>
  <path class="ink no" d="M10 91 L96 88"/>
  <text x="12" y="166" font-size="18">truth 60%?</text>
  <path class="ink" d="M206 160 L366 160 M206 152 L206 168 M366 152 L366 168"/>
  <text x="202" y="192" font-size="15" class="soft">ordinary: 39% to 81%</text>
  <text x="380" y="166" font-size="18">stays</text>
  <text x="12" y="222" font-size="16" class="soft">keep every truth that makes my result ordinary</text>
</svg>
</figure>

"Ordinary" needs a line. Scores pile up in a bell shape around the truth, and about 95 in 100 land within 1.96 standard errors of it. That 1.96 is the usual choice, and "two" is its rounded form.

<predict-q id="p-out" kind="choice">

Suppose the truth is 50%. With 20 examples the standard error is 11.2 points, so ordinary results run from 28% to 72%. Your result is 70%. Does 50% stay on the list?

- <span data-correct>It stays</span>
- It is crossed out

<div slot="reveal">

**It stays.** 70% is inside 28% to 72%, just. A system that is no better than a coin toss is still possible after 14 of 20.

</div>
</predict-q>

You use this logic when you read a bug report: which causes would make this symptom normal? You keep those and drop the rest. The comparison stops at one point. A cause can be proved by a fix. A true rate stays unseen, and you only narrow it down.

The second question is the size. An interval shrinks with √n, so you can fix the width you need first and solve for n. The answer depends on what you ask:

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Two questions, two sizes. How good is it, to within 5 points, near 70 percent: 323 examples. Is the new one 5 points better: 1247 examples for each version.">
  <text x="12" y="30" font-size="19">how good is it?</text>
  <text x="26" y="56" font-size="17">70%, give or take 5</text>
  <text x="26" y="84" font-size="21">323 examples</text>
  <path class="ink" d="M12 102 Q140 106 280 101"/>
  <text x="12" y="132" font-size="19">is B 5 points better?</text>
  <text x="26" y="158" font-size="17">70% against 75%</text>
  <text x="26" y="186" font-size="21">1,247 for each</text>
  <path class="ink hl" d="M24 194 Q90 200 168 193"/>
  <text x="26" y="214" font-size="15" class="soft">two noisy numbers, not one</text>
</svg>
</figure>

A comparison costs more because both scores move. You will compute both numbers.

## Code along

Four steps. Replace each `____` and press **Run**. Supplied: `mean`, `standard_error(p, n)`, `GRADES_A`, and `chance_to_see`, which appears in step 4.

### Step 1: a bootstrap

`rng.choices(grades, k=n)` draws n items and puts each one back, so some grades appear twice and others not at all. That is the point: each redraw is a slightly different eval set.

<py-cell id="s1-bootstrap" title="Step 1 · redraw your own sample" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import random

def bootstrap(grades, runs=2000, seed=0):
    rng, n = random.Random(seed), len(grades)
    return [mean(____) for _ in range(runs)]         # the pass rate of one redraw, with replacement

def middle_95(values):
    ordered = sorted(values)
    cut = round(____ * len(ordered))                 # which share to cut off at EACH end?
    return ordered[cut], ordered[-cut - 1]

rates = bootstrap(GRADES_A)
print("measured:", mean(GRADES_A))
print("five redraws:", rates[:5])
low, high = middle_95(rates)
print(f"middle 95% of 2,000 redraws: {low:.0%} to {high:.0%}")
</script>
<script type="text/x-python" data-part="solution">
import random

def bootstrap(grades, runs=2000, seed=0):
    rng, n = random.Random(seed), len(grades)
    return [mean(rng.choices(grades, k=n)) for _ in range(runs)]         # the pass rate of one redraw, with replacement

def middle_95(values):
    ordered = sorted(values)
    cut = round(0.025 * len(ordered))                # which share to cut off at EACH end?
    return ordered[cut], ordered[-cut - 1]

rates = bootstrap(GRADES_A)
print("measured:", mean(GRADES_A))
print("five redraws:", rates[:5])
low, high = middle_95(rates)
print(f"middle 95% of 2,000 redraws: {low:.0%} to {high:.0%}")
</script>
<script type="text/x-python" data-part="check">
_r = bootstrap(GRADES_A)
assert len(set(_r)) > 1, "Every redraw has the same pass rate. rng.sample(grades, n) and a shuffle keep all 100 grades each time. Draw with replacement: rng.choices(grades, k=n)."
assert all(0 <= x <= 1 for x in _r) and abs(sum(_r) / len(_r) - 0.24) < 0.01, f"The redraws should centre on the measured 24%. Yours centre on {sum(_r) / len(_r):.3f}. Draw from grades, with k=n."
_spread = (sum((x - 0.24) ** 2 for x in _r) / len(_r)) ** 0.5
assert 0.035 < _spread < 0.05, f"The redraws scatter by {100 * _spread:.1f} points, and 100 grades should give about 4.3. Is each redraw as large as the original? Use k=n."
_m = middle_95(list(range(1000)))
assert _m != (50, 949), "You cut 5% off each end, which leaves the middle 90%. For 95% the two ends share the 5%: 0.025 each."
assert _m == (25, 974), f"For the numbers 0 to 999 the middle 95% runs from 25 to 974. Yours runs from {_m[0]} to {_m[1]}. Cut 0.025 at each end."
</script>
<div data-hint>One redraw is <code>rng.choices(grades, k=n)</code>.</div>
<div data-hint>The middle 95% leaves out 5% in total, half at each end: <code>0.025</code>.</div>
</py-cell>

Prompt A's 24% could be anything from 16% to 33%. You used no formula, which is the strength of this method: replace `mean` with a median or a cost per ticket and the code still works.

### Step 2: try every truth

Now the other way. For each candidate truth, ask how far your result lies from it, measured in that candidate's own standard errors.

<py-cell id="s2-search" title="Step 2 · keep the truths that fit" uses="eval_stats">
<script type="text/x-python" data-part="starter">
def fits(passed, n, truth):
    """Would passed of n be an ordinary result if this were the true rate?"""
    distance = abs(passed / n - truth)
    return distance <= 1.96 * standard_error(____, n) + 1e-12      # whose spread? the candidate's

def try_every_truth(passed, n):
    kept = [i / 1000 for i in range(1001) if ____]                 # 0.000, 0.001 ... 1.000
    return kept[0], kept[-1]

print("40% fits 14 of 20?", fits(14, 20, 0.40))
print("60% fits 14 of 20?", fits(14, 20, 0.60))
for passed, n in [(14, 20), (24, 100), (20, 20)]:
    low, high = try_every_truth(passed, n)
    print(f"{passed} of {n}: {low:.1%} to {high:.1%}")
</script>
<script type="text/x-python" data-part="solution">
def fits(passed, n, truth):
    """Would passed of n be an ordinary result if this were the true rate?"""
    distance = abs(passed / n - truth)
    return distance <= 1.96 * standard_error(truth, n) + 1e-12     # whose spread? the candidate's

def try_every_truth(passed, n):
    kept = [i / 1000 for i in range(1001) if fits(passed, n, i / 1000)]      # 0.000, 0.001 ... 1.000
    return kept[0], kept[-1]

print("40% fits 14 of 20?", fits(14, 20, 0.40))
print("60% fits 14 of 20?", fits(14, 20, 0.60))
for passed, n in [(14, 20), (24, 100), (20, 20)]:
    low, high = try_every_truth(passed, n)
    print(f"{passed} of {n}: {low:.1%} to {high:.1%}")
</script>
<script type="text/x-python" data-part="check">
_p = try_every_truth(20, 20)
assert _p != (1.0, 1.0), "For 20 of 20 your range is 100% to 100%. You used the measured rate's spread, which is 0 here. Use the candidate's: standard_error(truth, n)."
assert fits(14, 20, 0.6) and not fits(14, 20, 0.4), "14 of 20 should fit a truth of 60% and not one of 40%. The spread is standard_error(truth, n)."
_a = try_every_truth(14, 20)
assert abs(_a[0] - 0.482) < 0.0011 and abs(_a[1] - 0.854) < 0.0011, f"14 of 20 should give 48.2% to 85.4%. Yours is {_a[0]:.1%} to {_a[1]:.1%}. Keep i / 1000 when fits(passed, n, i / 1000) is true."
assert abs(_p[0] - 0.839) < 0.0011 and _p[1] == 1.0, f"20 of 20 should give 83.9% to 100%. Yours is {_p[0]:.1%} to {_p[1]:.1%}."
</script>
<div data-hint>Each candidate predicts its own scatter: <code>standard_error(truth, n)</code>.</div>
<div data-hint>The candidate is <code>i / 1000</code>, so the test is <code>fits(passed, n, i / 1000)</code>. A <code>ValueError</code> from the square root means you passed <code>i</code> itself, a rate above 1.</div>
</py-cell>

There is the range from Predict. And look at the last line: after a perfect 20 of 20, a true rate of 84% is still on the list. This method does not go to zero width, because it asks each candidate for its own spread and never trusts the measured one.

### Step 3: the same thing as a formula

The two ends of the list are where the distance equals exactly 1.96 standard errors. That is an equation you can solve, and Go deeper does. The solution, with z = 1.96:

$$\frac{\hat p + \frac{z^2}{2n} \;\pm\; z\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}$$

Here $\hat p$ ("p-hat") is the measured rate. You do not need to remember this. You need to recognise it, and to have a test for it.

<py-cell id="s3-wilson" title="Step 3 · Wilson's formula, tested by your search" uses="eval_stats" needs="s2-search">
<script type="text/x-python" data-part="starter">
import math

def wilson(passed, n, z=1.96):
    p = passed / n
    shrink = 1 + z * z / n
    middle = (p + ____) / shrink                                   # the term added to p-hat in the formula
    half = z * math.sqrt(p * (1 - p) / n + ____) / shrink          # the second term under the root
    return middle - half, middle + half

print("            search            formula")
for passed, n in [(14, 20), (24, 100), (20, 20), (1, 50)]:
    a, b = try_every_truth(passed, n), wilson(passed, n)
    print(f"{passed:3d} of {n:3d}  {a[0]:.3f} to {a[1]:.3f}   {b[0]:.3f} to {b[1]:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def wilson(passed, n, z=1.96):
    p = passed / n
    shrink = 1 + z * z / n
    middle = (p + z * z / (2 * n)) / shrink                        # the term added to p-hat in the formula
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / shrink          # the second term under the root
    return middle - half, middle + half

print("            search            formula")
for passed, n in [(14, 20), (24, 100), (20, 20), (1, 50)]:
    a, b = try_every_truth(passed, n), wilson(passed, n)
    print(f"{passed:3d} of {n:3d}  {a[0]:.3f} to {a[1]:.3f}   {b[0]:.3f} to {b[1]:.3f}")
</script>
<script type="text/x-python" data-part="check">
for _k, _n in [(14, 20), (24, 100), (20, 20), (1, 50), (180, 200)]:
    _a, _b = try_every_truth(_k, _n), wilson(_k, _n)
    assert abs(_a[0] - _b[0]) < 0.0015 and abs(_a[1] - _b[1]) < 0.0015, f"For {_k} of {_n} your search says {_a[0]:.3f} to {_a[1]:.3f} and your formula {_b[0]:.3f} to {_b[1]:.3f}. They must agree. Check the brackets: z * z / (2 * n) is added to p, and z * z / (4 * n * n) goes under the root. In Python, z * z / 2 * n multiplies by n."
</script>
<div data-hint>The first gap is z² ÷ 2n. In Python: <code>z * z / (2 * n)</code>, with the brackets.</div>
<div data-hint>The second is z² ÷ 4n²: <code>z * z / (4 * n * n)</code>.</div>
</py-cell>

A slow, obvious version tested a fast, unreadable one. Keep that habit for every formula you copy.

### Step 4: plan the size

To know one rate to within a margin, set 1.96 standard errors equal to the margin and solve for n:

$$n = \frac{1.96^2 \times p(1-p)}{\text{margin}^2}$$

To see that B beats A by a gap, two things change. Both versions add noise, so you add both variances. And hitting the line exactly would give you a coin toss: half the time luck pushes the score below it. You want a real gap to show up in, say, 80 of 100 tries. That share is called [[power|statistical-power]], and it adds 0.84 to the 1.96.

<py-cell id="s4-plan" title="Step 4 · how many examples?" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import math

def to_measure(p, margin):
    """Examples needed to know one pass rate near p, plus or minus margin."""
    return math.ceil(1.96 ** 2 * p * (1 - p) / ____)

def to_compare(a, b):
    """Examples needed FOR EACH version to see the step from a to b in 80 of 100 tries."""
    noise = ____                                       # the variance of one grade from A, plus one from B
    return math.ceil((1.96 + 0.84) ** 2 * noise / (b - a) ** 2)

print("70%, plus or minus 5 points:", to_measure(0.70, 0.05))
n = to_compare(0.70, 0.75)
print("70% against 75%            :", n, "for each version")
for size in (100, 400, n):
    print(f"  with {size:4d} each, a real 5-point gain shows up in {chance_to_see(0.70, 0.75, size):.0%} of tries")
</script>
<script type="text/x-python" data-part="solution">
import math

def to_measure(p, margin):
    """Examples needed to know one pass rate near p, plus or minus margin."""
    return math.ceil(1.96 ** 2 * p * (1 - p) / margin ** 2)

def to_compare(a, b):
    """Examples needed FOR EACH version to see the step from a to b in 80 of 100 tries."""
    noise = a * (1 - a) + b * (1 - b)                  # the variance of one grade from A, plus one from B
    return math.ceil((1.96 + 0.84) ** 2 * noise / (b - a) ** 2)

print("70%, plus or minus 5 points:", to_measure(0.70, 0.05))
n = to_compare(0.70, 0.75)
print("70% against 75%            :", n, "for each version")
for size in (100, 400, n):
    print(f"  with {size:4d} each, a real 5-point gain shows up in {chance_to_see(0.70, 0.75, size):.0%} of tries")
</script>
<script type="text/x-python" data-part="check">
_m = to_measure(0.7, 0.05)
assert _m != 17, "You divided by the margin, not by its square. A margin half as wide needs four times the examples: margin ** 2."
assert _m == 323, f"To know a rate near 70% to within 5 points takes 323 examples. Yours says {_m}. Divide by margin ** 2."
_c = to_compare(0.7, 0.75)
assert _c not in (659, 588), "You counted the noise of one version only. Both scores move, so add both: a * (1 - a) + b * (1 - b)."
assert abs(_c - 1247) <= 1, f"70% against 75% takes about 1,247 examples for each version. Yours says {_c}. The noise is a * (1 - a) + b * (1 - b)."
assert to_compare(0.9, 0.95) == 432, "The formula should use a and b, not fixed numbers."
</script>
<div data-hint>The margin is squared: <code>margin ** 2</code>.</div>
<div data-hint>The variance of one grade is <code>p * (1 - p)</code>. Write it once for <code>a</code>, once for <code>b</code>, and add.</div>
</py-cell>

`chance_to_see` simulates the comparison and counts how often B comes out ahead by more than 1.96 standard errors of the difference. At the planned size it found the gain in 83% of 500 simulated tries. The plan said 80%, and 500 tries have a standard error of their own, about 2 points. With 100 examples each, you would miss a real 5-point gain 86 times in 100.

These sizes are for two separate sets of examples. If both versions answer the same examples you often need fewer, because an example that is hard for one tends to be hard for the other. [Is B really better than A?](#/l/11-evals/comparing-two-versions) uses that.

## Break it

<break-it id="b1">

**Experiment 1: bootstrap a perfect score.** Your eval passed 20 of 20, and you redraw it 2,000 times.

<predict-q id="b1-p" kind="number" answer="100" accept="100|1|100%">

What is the lower end of the bootstrap range, in percent?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 20 of 20, two ways" uses="eval_stats">
<script type="text/x-python" data-part="starter">
perfect = [1] * 20
low, high = middle_95(bootstrap(perfect))
print(f"bootstrap: {low:.0%} to {high:.0%}")

low, high = wilson(20, 20)
print(f"Wilson:    {low:.0%} to {high:.0%}")

low, high = middle_95(bootstrap([1] * 19 + [0]))
print(f"bootstrap of 19 of 20: {low:.0%} to {high:.0%}")
</script>
</py-cell>

<div slot="why">

**100%.** A bootstrap can only redraw what it has seen. With no failure in the bag, no redraw contains one, and the range is a single point. It looks like certainty and it is blindness.

The Wilson search asks about worlds you did not see: "what if the truth were 85%?" and finds that 20 of 20 is still on the ordinary side of the line. With one failure the bootstrap comes back to life, 85% to 100%, and still misses the low side, where Wilson says 76%. For a pass rate, use Wilson. Keep the bootstrap for numbers without a formula, and distrust it when the sample is small or lacks the rare case you care about.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: stop when it looks good.** The true rate is exactly 70%. You run 20 examples, compute a 95% interval, and stop with a headline if 70% is outside. If not, you add 20 more and look again, up to 400. Every single look is right 95 times in 100.

<predict-q id="b2-p" kind="choice">

In what share of such runs do you publish a wrong headline?

- About 5 in 100
- About 10 in 100
- <span data-correct>About 25 in 100</span>
- About 60 in 100

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one look, or twenty" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import random

rng, runs = random.Random(0), 1000
wrong_at_end = wrong_at_any_look = 0
for _ in range(runs):
    passed, alarms = 0, []
    for n in range(20, 401, 20):
        passed += eval_once(0.70, 20, rng)          # 20 more examples
        low, high = wilson(passed, n)
        alarms.append(not low <= 0.70 <= high)      # does the range miss the truth?
    wrong_at_end += alarms[-1]
    wrong_at_any_look += any(alarms)

print(f"look once, at 400 examples: wrong in {wrong_at_end / runs:.1%} of runs")
print(f"look 20 times, stop early : wrong in {wrong_at_any_look / runs:.1%} of runs")
</script>
</py-cell>

<div slot="why">

**About 1 in 4**, against about 5 in 100 for the patient team. These 1,000 runs gave 26.6%; working out every possible path exactly gives 24.3%, so the difference is the luck of the simulation. Each look is another chance for bad luck, and you stop at the first one that looks like news. It is the flaky test that is rerun until it is green, with one difference: here you can fix it by deciding in advance.

Choose n before you start, run it, and look once. Watching a run for crashes is fine. Deciding by the score on the way is not. The same thing happens when you try ten prompts and report the best one's interval: you took ten looks.

</div>
</break-it>

## In real models

What lasts, with the evidence:

- **The interval most people write first is the weak one.** That is the measured rate ± 1.96 standard errors, often called the Wald or normal interval. Brown, Cai and DasGupta studied it in 2001 and report "chaotic coverage properties". Common textbook rules about when it is safe "cannot be trusted". For small n they recommend the Wilson interval or one other, called Jeffreys.
- **An interval should not contain impossible values.** The handbook of NIST, the US standards institute, gives the Wilson formula you built and names as an advantage that "the lower limit cannot be negative". The simple interval for 1 of 20 starts at −4.6%.
- **The bootstrap is general, and often not needed.** Miller's paper on evals calls it "unnecessary unless a complicated sampling scheme or estimator is being used". For a plain average, the formula does the job.
- **Small gaps need large sets.** The paper's worked example asks for a 3-point difference between two models that answer the same questions, seen 80% of the time. The answer is about 969 questions. Its inputs are made up and called "reasonable" by the author, who concludes that new evals "should contain at least 1,000 questions in order to have good signaling ability".

<right-now checked="2026-12-26">

**Check the default of your library.** In statsmodels, a common Python statistics package, `proportion_confint(count, nobs)` uses `method='normal'` unless you say otherwise. That is the weak interval. Write `method='wilson'` to get the one from this lesson. <claim-tag kind="documented"></claim-tag>

Source: [statsmodels: proportion_confint](https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.proportion_confint.html)

</right-now>

<predict-q id="m-plan" kind="choice">

Your team has 200 graded examples, near 70%, and wants to detect a 2-point gain from a new prompt, on separate examples. What do you say?

- Fine, 200 is a lot
- Use the bootstrap to get a narrower range
- <span data-correct>This set cannot answer that. It would take about 8,000 per version</span>
- Look every day until the difference shows

<div slot="reveal">

**About 8,000 per version**: `to_compare(0.70, 0.72)` gives 8,068. No choice of interval makes up for missing examples. Say it before the run, and offer a question that 200 can answer: is there a large gain, or does one kind of message fail much more often?

</div>
</predict-q>

## Go deeper

### What "95%" is a promise about

It is a promise about the method. Over many evals, about 95 in 100 of the ranges made this way contain their truth. For the one range in your hand, the truth is inside or it is not, and nothing on the page says which.

People often say "there is a 95% chance that the true rate is in here". In a meeting that does little harm. Strictly it answers another question, one that needs a statement of what you believed before the test. The strict reading matters in two cases: when you made many intervals, since about 1 in 20 is wrong and you do not know which one, and when you know something the data does not, such as that this check never passes above 60%.

Outside the range does not mean impossible. Inside does not mean equally likely: rates near the middle fit your result better than those at the edges.

### Where Wilson's formula comes from

The edges are the truths p at which the distance equals exactly z standard errors. Write p̂ for the measured rate.

```
|p̂ − p| = z × √( p(1 − p) ÷ n )

square both sides:
(p̂ − p)² = z² × p(1 − p) ÷ n

collect the powers of p:
(1 + z²/n) p²  −  (2p̂ + z²/n) p  +  p̂²  =  0
```

That is a quadratic equation, and the school formula for it gives the expression in step 3. The two solutions are the two ends.

The middle of the range has a friendly reading. It equals (passed + z²/2) ÷ (n + z²), and z² is 3.84. So **Wilson's middle is the rate you would get after adding about two passes and two failures.** For 14 of 20: 15.92 ÷ 23.84 = 66.8%, pulled from 70% a little towards 50%. With 20 examples, four extra ones matter. With 2,000 they vanish.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="The middle of the Wilson range is the rate after adding about two passes and two failures. 14 of 20 becomes 15.92 of 23.84, which is 66.8 percent. The range is not symmetric around 70: it reaches 22 points down and 15 up.">
  <text x="12" y="30" font-size="19">14 of 20  +  about 2 passes, 2 failures</text>
  <text x="12" y="60" font-size="19">middle = 66.8%, not 70%</text>
  <path class="ink hl" d="M10 68 Q100 74 212 67"/>
  <path class="ink" d="M60 112 L402 112 M60 102 L60 122 M402 102 L402 122"/>
  <path class="ink" d="M262 100 L262 124"/>
  <text x="44" y="146" font-size="17">48%</text>
  <text x="248" y="146" font-size="17">70%</text>
  <text x="384" y="146" font-size="17">85%</text>
  <text x="130" y="100" font-size="16" class="soft">22 down</text>
  <text x="306" y="100" font-size="16" class="soft">15 up</text>
</svg>
</figure>

### Exercise: does it keep its promise?

A 95% method should catch the truth in 95 of 100 evals. You can compute that exactly, without random numbers. For a chosen truth, go through every possible count k, take its chance from the binomial formula, and add up the chances of those counts whose range contains the truth. The result is called [[coverage]].

<py-cell id="d1-coverage" title="Exercise · exact coverage" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import math

def coverage(method, truth, n):
    """In what share of evals does the range from `method` contain the truth?"""
    total = 0
    for k in range(n + 1):
        chance = math.comb(n, k) * truth ** k * (1 - truth) ** (n - k)      # the chance of exactly k passes
        low, high = method(k, n)
        if ____:
            total += ____
    return total

print("20 examples   plain   Wilson")
for truth in (0.5, 0.7, 0.8, 0.9, 0.95):
    print(f"  truth {truth:.0%}   {coverage(plain, truth, 20):.1%}   {coverage(wilson, truth, 20):.1%}")
</script>
<script type="text/x-python" data-part="solution">
import math

def coverage(method, truth, n):
    """In what share of evals does the range from `method` contain the truth?"""
    total = 0
    for k in range(n + 1):
        chance = math.comb(n, k) * truth ** k * (1 - truth) ** (n - k)      # the chance of exactly k passes
        low, high = method(k, n)
        if low <= truth <= high:
            total += chance
    return total

print("20 examples   plain   Wilson")
for truth in (0.5, 0.7, 0.8, 0.9, 0.95):
    print(f"  truth {truth:.0%}   {coverage(plain, truth, 20):.1%}   {coverage(wilson, truth, 20):.1%}")
</script>
<script type="text/x-python" data-part="check">
_c = coverage(wilson, 0.8, 20)
assert _c <= 1.000001, f"A share cannot be above 1, and yours is {_c}. Add the chance of k passes, not 1, for each count whose range contains the truth."
assert abs(_c - (1 - 0.9563)) > 0.01, "You added up the misses. Count the evals whose range contains the truth: low <= truth <= high."
assert abs(_c - 0.9563) < 0.001, f"For Wilson at a truth of 80% with 20 examples, coverage is 95.6%. Yours is {_c:.1%}."
assert abs(coverage(plain, 0.95, 20) - 0.6391) < 0.001, "For the plain interval at 95% with 20 examples, coverage is 63.9%. Use the method that was passed in."
</script>
<div data-hint>The range contains the truth when <code>low &lt;= truth &lt;= high</code>.</div>
<div data-hint>Each count k happens with its own chance, so add <code>chance</code>, not 1.</div>
</py-cell>

At a truth of 95% and 20 examples, the plain interval keeps its "95%" promise in only 64 of 100 evals. Wilson keeps it in 92.5. Neither gives exactly 95, because a count is a whole number and coverage moves in jumps. With 100 examples the plain one is still at 88% there. Good systems live near 95%, so this is not a rare corner. It is where you will work.

### Exercise: redraw families, not messages

Our 100 messages come from 20 templates, five from each, and messages from one template tend to pass or fail together. The bootstrap of step 1 drew single messages, as if all were separate. The repair is one line of thought: **redraw whatever was drawn in the first place.** Draw 20 templates, and take all five grades of each.

<py-cell id="d2-families" title="Exercise · a bootstrap by template" uses="eval_stats">
<script type="text/x-python" data-part="starter">
import random

def family_bootstrap(grades, family, runs=2000, seed=0):
    groups = {}
    for grade, name in zip(grades, family):
        groups.setdefault(name, []).append(grade)
    groups, rng = list(groups.values()), random.Random(seed)       # 20 lists of 5 grades
    rates = []
    for _ in range(runs):
        drawn = ____                                               # as many whole groups as there are, with replacement
        rates.append(mean([grade for group in drawn for grade in group]))
    return rates

for name, grades in [("A", GRADES_A), ("B", GRADES_B)]:
    one = middle_95(bootstrap(grades))
    fam = middle_95(family_bootstrap(grades, FAMILY))
    print(f"{name}: by message {one[0]:.0%} to {one[1]:.0%}, by template {fam[0]:.0%} to {fam[1]:.0%}")
</script>
<script type="text/x-python" data-part="solution">
import random

def family_bootstrap(grades, family, runs=2000, seed=0):
    groups = {}
    for grade, name in zip(grades, family):
        groups.setdefault(name, []).append(grade)
    groups, rng = list(groups.values()), random.Random(seed)       # 20 lists of 5 grades
    rates = []
    for _ in range(runs):
        drawn = rng.choices(groups, k=len(groups))                 # as many whole groups as there are, with replacement
        rates.append(mean([grade for group in drawn for grade in group]))
    return rates

for name, grades in [("A", GRADES_A), ("B", GRADES_B)]:
    one = middle_95(bootstrap(grades))
    fam = middle_95(family_bootstrap(grades, FAMILY))
    print(f"{name}: by message {one[0]:.0%} to {one[1]:.0%}, by template {fam[0]:.0%} to {fam[1]:.0%}")
</script>
<script type="text/x-python" data-part="check">
_r = family_bootstrap(GRADES_A, FAMILY)
_s = sd(_r)
assert _s > 0, "Every redraw is the same. Draw with replacement: rng.choices(groups, k=len(groups))."
assert _s < 0.08, f"Your redraws scatter by {100 * _s:.1f} points, which is too much. Draw as many groups as there are: k=len(groups)."
assert _s > 0.05, f"Your redraws scatter by {100 * _s:.1f} points, and drawing 20 templates gives about 6. Did you draw 100 groups? There are only 20: k=len(groups)."
</script>
<div data-hint>It is the call from step 1, with the list of groups in place of the list of grades.</div>
<div data-hint><code>rng.choices(groups, k=len(groups))</code></div>
</py-cell>

By template, prompt A runs from 13% to 36%, where it ran from 16% to 33%. The extra examples from one template bought less than they seemed to. Twenty families is few, so take this range as rough too.

### Where the 0.84 comes from

Picture two bell curves for the measured difference: one centred on 0 (no real gain) and one centred on the true gap. You announce a gain when the difference is more than 1.96 standard errors above 0. If the true gap sat exactly on that line, half of its bell would fall below, and you would miss it half the time. Move the gap further out until only 20% of its bell is below the line. In a bell curve, 80% of the area lies above the point 0.84 standard deviations below its middle. So the gap must be 1.96 + 0.84 = 2.8 standard errors.

```
gap = 2.8 × √( (a(1 − a) + b(1 − b)) ÷ n )
n   = 2.8² × (a(1 − a) + b(1 − b)) ÷ gap²
```

For 90 of 100 tries, use 1.28 in place of 0.84: 3.24² against 2.8², about a third more examples.

Turn it around when the set is fixed. With 100 examples for each version near 70%, the smallest gap you can expect to see is 2.8 × √(0.42 ÷ 100) = 18 points. That number is called the minimum detectable effect. Write it in the plan, before anyone sees a result.

| From | To | Examples for each version |
|---|---|---|
| 70% | 90% | 59 |
| 70% | 80% | 291 |
| 70% | 75% | 1,247 |
| 70% | 72% | 8,068 |
| 90% | 95% | 432 |

The last row is cheaper than the third for the same 5 points: near 100% each grade varies less. Our own prompts, 24% and 32%, would need 490 for each version on separate examples. We have 100.

### Which method when

| Situation | Use | Why |
|---|---|---|
| One pass rate, any n | Wilson | Behaves for small n and near 0% or 100% |
| Large n, rate far from the ends | Plain gives nearly the same | 700 of 1,000: 67.2% to 72.8% plain, 67.1% to 72.8% Wilson |
| Median, percentile, ratio, cost per success | Bootstrap | No simple formula |
| Examples in families | Bootstrap by family, or a clustered standard error | The others assume independent examples |
| No failure in n tries | One-sided limit: failures are below about 3 ÷ n | 1 − 0.05^(1/n), used in [Prompt attacks](#/l/8-building/prompt-attacks) |
| Two versions on the same examples | A paired method | [A later lesson](#/l/11-evals/comparing-two-versions) |
| The model answers differently each time | Several runs per example | [Repeated runs](#/l/11-evals/repeated-runs) |

Two limits of the bootstrap. It cannot say much about extremes, such as the slowest request, because no redraw is slower than the slowest you saw. And it copies every defect of the sample: a set without angry customers stays without them.

### Common bugs, and how to find them

| Symptom | Likely cause | Look at |
|---|---|---|
| Every redraw gives the same rate | `sample` or `shuffle` where `choices` was meant | Print five redraws |
| The range is too narrow, by a lot | Rows are copies or cousins | Count documents, customers, templates |
| A limit is below 0% or above 100% | The plain interval | Switch to Wilson |
| Zero width at 100% | Plain or bootstrap on a perfect score | Same |
| Wilson looks lopsided | It is, and it should be | Nothing to fix |
| A bootstrap range changes on every run | No seed, or too few redraws | Fix the seed, use 2,000 or more |
| Every "significant" gain vanishes a week later | Early stopping, or the best of many tries | How often did you look? |

### In production

- **Put the interval in the report, computed by one shared function.** Two teams with two interval methods will argue about the methods.
- **Write down n, the smallest gap that matters and the decision rule before the run.** It takes three lines in the pull request.
- **Gate on the lower end when a failure is expensive.** "The lower end is above 90%" is a stronger rule than "the score is above 90%". It also makes people collect examples: 95 of 100 has a Wilson range that starts at 88.8%, and 190 of 200 starts at 91.0%.
- **Spend on the question, not on n.** A large, obvious failure needs 20 examples and an hour of reading. A 2-point difference needs thousands. If 2 points would not change what you ship, do not measure them.
- **Price it.** Examples × versions × runs × cost per answer, plus grading. When a person grades, that is the largest item, so plan the size with them.

### Harder exercises

1. Write `smallest_gap(p, n)` from the formula above, and check it with `chance_to_see`: at that gap, does B come out ahead in about 80 of 100 tries?
2. Rerun Experiment 2 with 99% intervals (z = 2.576) on the way. How many wrong headlines remain after 20 looks? Is that enough?
3. Bootstrap a p95 latency from 100 invented request times, then from 20. When does the upper end stop moving?

### Interview questions

**Our eval went from 85 to 88 of 100. Ship?**
Not on the score. Wilson gives 76.7% to 90.7% for the first, so 88% is well inside. If both ran on the same 100 examples, I compare example by example. If they were separate sets, 100 each can only show gaps of roughly 14 points. I read the changed examples, and I ship for other reasons if the change is safe and simple.

**What does a 95% confidence interval mean?**
The method that made it catches the true value in about 95 of 100 repetitions. It covers the luck of the draw only. It does not cover a biased set or a wrong check.

**Why not use p ± 1.96 standard errors?**
It fails where good systems live. At a truth of 95% with 20 examples it contains the truth 64% of the time, and at a perfect score it has no width. Wilson costs one more line.

**How many examples do we need?**
For what decision? To know one rate near 70% to within 5 points, about 320. To see a 5-point gain on separate sets, about 1,250 each. To find the most common failure, a few dozen, read by a person.

**When would you bootstrap?**
When the number has no simple formula: a median, a ratio such as cost per success, a score over families. I redraw the unit that was sampled, such as the customer. I do not trust it on tiny samples or for extremes.

**Why is it wrong to check the result daily and stop when it is significant?**
Each look is another chance of a false alarm. In our simulation 20 looks turned 5% into about 25%. I fix n in advance, or use a method made for repeated looks.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How does the Wilson interval decide whether a true rate of 50% belongs in the range for 14 of 20? Why does this still work for 20 of 20?

<div slot="answer">

It asks whether 14 of 20 would be an ordinary result if the truth were 50%: is 70% within 1.96 of 50%'s own standard errors? It is, so 50% stays. For 20 of 20 the spread comes from each candidate truth and not from the measured 100%, so it is not zero. The range is 84% to 100%.

</div>
</recall-q>
<recall-q id="r2">

About how many examples do you need to know one rate near 70% to within 5 points, and to see a gain from 70% to 75%? Why is the second so much larger?

<div slot="answer">

About 320, and about 1,250 for each version on separate examples. In a comparison both scores move, so two variances add up. And you want to see a real gap in 80 of 100 tries, which needs 2.8 standard errors instead of 1.96.

</div>
</recall-q>
<recall-q id="r3">

Name two ways to get a false result from a correct interval method.

<div slot="answer">

Look again and again and stop when the range says what you hoped: 20 looks gave a wrong headline in about 27 of 100 runs. Or treat related examples as separate: by template, prompt A's range was 13% to 36% and not 16% to 33%. Reporting the best of many tries is the first one again.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="miller-error-bars,brown-cai-dasgupta-2001,nist-proportion-intervals,statsmodels-proportion-confint,python-random-module,anthropic-statistical-approach-evals"></res-list>
