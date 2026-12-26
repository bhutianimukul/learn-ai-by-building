---
id: 1-neural-networks/anomaly-detection
title: Classical ML 10: anomaly detection
build: Two detectors on a stream of metrics, a z-score and an isolation forest, and the one change of input that lets both find all three faults.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["probability-distribution-basics"]
widget: anomaly-detection
sources:
  - Liu, Ting and Zhou, Isolation Forest | https://www.lamda.nju.edu.cn/publication/icdm08b.pdf | 2008
  - NIST/SEMATECH e-Handbook, Detection of outliers | https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm | opened 2026-12-26
  - scikit-learn 1.10, IsolationForest | https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html | opened 2026-12-26
  - scikit-learn 1.10 user guide, Novelty and outlier detection | https://scikit-learn.org/stable/modules/outlier_detection.html | opened 2026-12-26
  - Prometheus documentation, Query functions | https://prometheus.io/docs/prometheus/latest/querying/functions/ | opened 2026-12-26
  - Google, The Site Reliability Workbook, Alerting on SLOs | https://sre.google/workbook/alerting-on-slos/ | opened 2026-12-26
---

You have thousands of metrics and almost no labelled incidents. Nobody can tell you what the next fault will look like. [[Anomaly detection|anomaly-detection]] turns the question around: learn what is usual, and point at what is not. You will build two detectors. The surprise is that the choice between them matters less than what you feed them.

### What runs on this page

- **Made-up data**: two weeks of one service, hour by hour, which makes 336 hours. Each hour has its traffic (requests per second) and its latency (the milliseconds a typical request takes). We planted the rule: quiet at 3 am, busy at 3 pm, and slower when busy. Then we planted three faults.
- **Plain Python.** Every number is computed here. No language model runs. Libraries named on this page were read about, not run.

## Predict

Over the two weeks the mean latency is 175.7 ms. The [[standard deviation|standard-deviation]], the typical distance from the mean, is 38.9 ms. At 3 am on day 9 the latency is 215 ms.

<predict-q id="p-z" kind="number" answer="1.0" tolerance="0.06">

How many standard deviations is that above the mean?

<div slot="reveal">

**1.0.** (215 − 175.7) ÷ 38.9 = 1.01. A common rule sounds an alarm beyond 3, so this hour looks perfectly normal.

It is a fault. At 3 am this service normally needs 125 ms. 215 ms is an ordinary value for the afternoon, at the wrong time of day.

</div>
</predict-q>

## Play

Two weeks of traffic and latency. The faults are marked A, B and C under the picture. A detector gives each hour a score, and the hours with the highest scores are flagged. Three things to try:

1. Keep **3 hours to flag** and go through the four detectors. Which faults does each one find?
2. With **forest on traffic and latency**, raise the number of flagged hours. Can you reach C?
3. Tick **Remove the three faults**. What do the detectors flag now?

<odd-hours id="oh"></odd-hours>

The player shows how a forest looks at one hour: random cuts, until the hour is alone. Choose the hour in the box above. It stops twice to ask you something.

<flow-player flow="cut-until-alone" input-from="#oh" title="How many cuts until it is alone?"></flow-player>

## The idea

### Odd compared with what?

The three faults are odd in three different ways.

| | What happened | Latency | Why it is odd |
|---|---|---|---|
| **A**, spike | day 7, 22:00 | 420 ms | No normal hour is ever that slow |
| **B**, slow night | day 9, 03:00 | 215 ms | Normal by day, not with the little traffic of 3 am |
| **C**, quiet afternoon | day 11, 14:00 | 130 ms | Traffic 120 and latency 130 are a normal pair at night. It is 2 pm |

A is odd by itself. B and C are odd only in their context. A detector sees the columns you give it and nothing else. If the hour of the day is not in them, C does not exist.

### Detector 1: the z-score

The [[z-score]] is what you computed in Predict: `(value - mean) / standard deviation`. It says how far out a value is, in steps of the typical distance.

It has a weakness. The mean and the standard deviation are computed from data that contains the faults, and a wild value moves both. The **median**, the middle of the sorted values, hardly moves. So a robust version replaces the mean with the median, and the standard deviation with the [[median absolute deviation|median-absolute-deviation]] (MAD): the median of the distances from the median.

`robust z = 0.6745 * (value - median) / MAD`

The 0.6745 only makes both versions agree on a bell curve. The NIST handbook suggests a limit of 3.5 for this one.

<predict-q id="i-mad" kind="number" answer="1">

Five readings: 10, 11, 9, 10, 90. The median is 10. What is the MAD?

<div slot="reveal">

**1.** The distances from 10 are 0, 1, 1, 0 and 80. Sorted: 0, 0, 1, 1, 80. The middle one is 1. The 90 has no more say than the 11. Its robust z is 0.6745 × 80 ÷ 1 = 54.

</div>
</predict-q>

### Detector 2: the isolation forest

The second detector never asks what is normal. It asks: *how easily can this point be cut off from the others?* Pick a column at random. Cut at a random place between its smallest and largest value. Keep the side with your point. Repeat until it is alone. A point far out is alone after a few cuts. A point in the crowd needs many. In the words of the paper, anomalies are "few and different".

One series of random cuts is luck. So the [[isolation forest|isolation-forest]] does it with 100 trees and takes the average.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 226" role="img" aria-label="A crowd of points and one point far away. One cut separates the far point. A point in the crowd is still with others after three cuts.">
  <path class="ink" d="M20 16 L20 160 L284 160"/>
  <circle cx="62" cy="122" r="3.5" class="ink"/><circle cx="76" cy="108" r="3.5" class="ink"/><circle cx="88" cy="126" r="3.5" class="ink"/><circle cx="98" cy="104" r="3.5" class="ink"/><circle cx="110" cy="118" r="3.5" class="ink"/><circle cx="72" cy="136" r="3.5" class="ink"/><circle cx="104" cy="136" r="3.5" class="ink"/>
  <circle cx="242" cy="42" r="4.5" class="ink"/>
  <path class="ink hl" d="M172 18 L172 158"/>
  <text x="186" y="74" font-size="16">alone after</text>
  <text x="186" y="93" font-size="16">1 cut</text>
  <path class="ink" d="M82 92 L82 156 M22 114 L170 114"/>
  <text x="26" y="80" font-size="16">still a crowd</text>
  <text x="14" y="190" font-size="16" class="soft">few cuts = odd.</text>
  <text x="14" y="212" font-size="16" class="soft">no mean, no distance, no labels</text>
</svg>
</figure>

If you know [decision trees](#/l/1-neural-networks/decision-trees), these are trees too, with one difference: nobody looks for the best cut. The cuts are random, and only the depth counts.

## Code along

Four steps. Replace each `____` and press **Run**.

Loaded for you: `TRAFFIC` and `LATENCY`, 336 numbers each, and `FAULTS`, a dictionary from hour number to name. `clock(hour)` writes an hour number as a day and a time. `mean`, `median` and `stdev` are there too.

### Step 1: the z-score

<py-cell id="s1-z" title="Step 1 · distance from the mean" uses="metric_stream">
<script type="text/x-python" data-part="starter">
def z_scores(values):
    m, s = mean(values), stdev(values)
    return [____ for v in values]

z = z_scores(LATENCY)
for hour, name in FAULTS.items():
    print(f"{name:16} {clock(hour):14} latency {LATENCY[hour]}  z {z[hour]:.1f}")
print("hours beyond 3:", [clock(i) for i, score in enumerate(z) if abs(score) > 3])
</script>
<script type="text/x-python" data-part="solution">
def z_scores(values):
    m, s = mean(values), stdev(values)
    return [(v - m) / s for v in values]

z = z_scores(LATENCY)
for hour, name in FAULTS.items():
    print(f"{name:16} {clock(hour):14} latency {LATENCY[hour]}  z {z[hour]:.1f}")
print("hours beyond 3:", [clock(i) for i, score in enumerate(z) if abs(score) > 3])
</script>
<script type="text/x-python" data-part="check">
_z = z_scores([1, 2, 3])
assert _z[0] != 1, "Your score for 1 among 1, 2, 3 is +1. It lies below the mean, so it should be negative: value minus mean, and no abs() yet."
assert all(abs(a - b) < 1e-9 for a, b in zip(_z, [-1, 0, 1])), f"Among 1, 2, 3 the mean is 2 and the standard deviation is 1, so the scores are -1, 0, 1. Yours are {_z}. Do you have brackets around v - m?"
assert abs(z_scores([10, 20, 30])[2] - 1) < 1e-9, "Divide by the standard deviation s, so that the score has no unit."
</script>
<div data-hint>Distance from the mean, divided by the standard deviation: <code>(v - m) / s</code>.</div>
<div data-hint>Without the brackets Python divides first: <code>v - m / s</code> is something else.</div>
</py-cell>

One fault of three. The spike has 6.3, the slow night 1.0 and the quiet afternoon −1.2.

### Step 2: compare with the same hour

The standard deviation of 38.9 ms is mostly the difference between day and night. That is no surprise to anybody, so take it out first: subtract what is usual for this hour of the day. It is the season from the [time series lesson](#/l/1-neural-networks/time-series), used the other way round. There you predicted it. Here you remove it and look at what is left.

<py-cell id="s2-hour" title="Step 2 · what is usual at this hour" uses="metric_stream" needs="s1-z">
<script type="text/x-python" data-part="starter">
def against_same_hour(values):
    usual = [median(values[h::24]) for h in range(24)]        # one number per hour of the day
    return [____ for i, v in enumerate(values)]               # hour i has the time of day i % 24

def robust_z(values):
    m = median(values)
    mad = ____                                                # the median distance from the median
    return [0.6745 * (v - m) / mad for v in values]

difference = against_same_hour(LATENCY)
r = robust_z(difference)
for hour, name in FAULTS.items():
    print(f"{name:16} usual {LATENCY[hour] - difference[hour]:.0f}  difference {difference[hour]:+.0f}  robust z {r[hour]:.1f}")
print("hours beyond 3.5:", [clock(i) for i, score in enumerate(r) if abs(score) > 3.5])
</script>
<script type="text/x-python" data-part="solution">
def against_same_hour(values):
    usual = [median(values[h::24]) for h in range(24)]        # one number per hour of the day
    return [v - usual[i % 24] for i, v in enumerate(values)]  # hour i has the time of day i % 24

def robust_z(values):
    m = median(values)
    mad = median(abs(v - m) for v in values)                  # the median distance from the median
    return [0.6745 * (v - m) / mad for v in values]

difference = against_same_hour(LATENCY)
r = robust_z(difference)
for hour, name in FAULTS.items():
    print(f"{name:16} usual {LATENCY[hour] - difference[hour]:.0f}  difference {difference[hour]:+.0f}  robust z {r[hour]:.1f}")
print("hours beyond 3.5:", [clock(i) for i, score in enumerate(r) if abs(score) > 3.5])
</script>
<script type="text/x-python" data-part="check">
_days = [h * 10 for h in range(24)] * 3
_days[30] += 7
_d = against_same_hour(_days)
assert _d[30] == 7, f"Three equal days, with 7 added at hour 30 (6 am on day 1). The difference there should be 7. Yours is {_d[30]}. The time of day of hour i is i % 24."
assert sum(abs(x) for x in _d) == 7, "All other hours equal their usual value, so their difference should be 0. Subtract usual[i % 24] from each value."
_r = robust_z([10, 11, 9, 10, 90])
assert abs(_r[4] - 0.6745 * 80) < 1e-6, f"For 10, 11, 9, 10, 90 the MAD is 1 and the last robust z is 54.0. Yours is {_r[4]:.1f}. The MAD is a median of absolute distances: median(abs(v - m) for v in values)."
</script>
<div data-hint>The usual value of hour <code>i</code> is <code>usual[i % 24]</code>. Subtract it from <code>v</code>.</div>
<div data-hint><code>median(abs(v - m) for v in values)</code>. A <code>ZeroDivisionError</code> means you left out <code>abs</code>: the median of the signed distances is 0.</div>
</py-cell>

All three, and nothing else: 32.0, 11.0 and −11.6. The way of scoring has hardly changed. The question has: not "is this latency high?" but "is it high *for 3 am*?"

### Step 3: grow one random tree

Now the second detector. `rows` is a list of points such as `(traffic, latency)`. `roll()` returns a random number from 0 to 1. A tree is either a number, the count of points left, or `(column, cut, left, right)`.

A full tree would be slow, and it is not needed: we look for points that are alone *early*. So growing stops at a depth limit. A point that ends in a group gets an estimate for the cuts that are missing. `average_path(n)` is that estimate, about how many cuts it takes to isolate one of `n` ordinary points.

<py-cell id="s3-tree" title="Step 3 · random cuts" uses="metric_stream">
<script type="text/x-python" data-part="starter">
def grow(rows, limit, roll, depth=0):
    if depth >= limit or len(rows) <= 1:
        return len(rows)
    column = int(roll() * len(rows[0]))                       # any column
    low, high = min(r[column] for r in rows), max(r[column] for r in rows)
    if low == high:
        return len(rows)
    cut = ____                                                # any place between low and high
    left = [r for r in rows if r[column] < cut]
    right = [r for r in rows if r[column] >= cut]
    return (column, cut, grow(left, limit, roll, depth + 1), grow(right, limit, roll, depth + 1))

def path_length(row, tree):
    cuts = 0
    while isinstance(tree, tuple):
        column, cut, left, right = tree
        tree = ____                                           # the side this row is on
        cuts += 1
    return cuts + average_path(tree)

rows, roll = list(zip(TRAFFIC, LATENCY)), dice(1)
trees = [grow(sample(rows, 256, roll), 8, roll) for _ in range(30)]
for hour in (190, 255):
    paths = [path_length(rows[hour], t) for t in trees]
    print(f"{clock(hour)} {rows[hour]}: first trees {[round(p, 1) for p in paths[:5]]}  average {mean(paths):.1f}")
</script>
<script type="text/x-python" data-part="solution">
def grow(rows, limit, roll, depth=0):
    if depth >= limit or len(rows) <= 1:
        return len(rows)
    column = int(roll() * len(rows[0]))                       # any column
    low, high = min(r[column] for r in rows), max(r[column] for r in rows)
    if low == high:
        return len(rows)
    cut = low + roll() * (high - low)                         # any place between low and high
    left = [r for r in rows if r[column] < cut]
    right = [r for r in rows if r[column] >= cut]
    return (column, cut, grow(left, limit, roll, depth + 1), grow(right, limit, roll, depth + 1))

def path_length(row, tree):
    cuts = 0
    while isinstance(tree, tuple):
        column, cut, left, right = tree
        tree = left if row[column] < cut else right           # the side this row is on
        cuts += 1
    return cuts + average_path(tree)

rows, roll = list(zip(TRAFFIC, LATENCY)), dice(1)
trees = [grow(sample(rows, 256, roll), 8, roll) for _ in range(30)]
for hour in (190, 255):
    paths = [path_length(rows[hour], t) for t in trees]
    print(f"{clock(hour)} {rows[hour]}: first trees {[round(p, 1) for p in paths[:5]]}  average {mean(paths):.1f}")
</script>
<script type="text/x-python" data-part="check">
_cuts = [grow([(100,), (200,)], 8, dice(k))[1] for k in range(1, 40)]
assert all(100 <= c <= 200 for c in _cuts), f"The points are 100 and 200, and one of your cuts is at {[c for c in _cuts if not 100 <= c <= 200][0]:.0f}. Start at low and add a random share of the distance: low + roll() * (high - low)."
assert len({round(c, 6) for c in _cuts}) > 20, "Your cut is always at the same place. It has to be random: use roll()."
_t = (0, 50, 1, (1, 10, 1, 4))
assert path_length((20, 0), _t) == 1, f"In the tree (0, 50, 1, (1, 10, 1, 4)) the row (20, 0) goes left at the first cut (20 < 50) and is alone: 1 cut. Yours says {path_length((20, 0), _t)}. Left holds the rows below the cut."
assert path_length((60, 5), _t) == 2, f"The row (60, 5) goes right, then left: 2 cuts. Yours says {path_length((60, 5), _t)}. Compare row[column], not row[0]."
assert abs(path_length((60, 30), _t) - 2 - average_path(4)) < 1e-9, "The row (60, 30) ends in a group of 4: 2 cuts plus average_path(4). Keep the last line of path_length."
</script>
<div data-hint>A random place between two numbers: start at <code>low</code> and add <code>roll()</code> times the distance <code>high - low</code>.</div>
<div data-hint>The rows below the cut went left, so <code>left if row[column] &lt; cut else right</code>.</div>
</py-cell>

Over 30 trees the spike is alone after 3.6 cuts on average, the ordinary afternoon after 12.8. Single trees jump around, and that is why there are many.

### Step 4: the forest and its score

The average becomes a score between 0 and 1:

`score = 2 ** (-average path / average_path(size))`

A point with the ordinary average gets 0.5. Fewer cuts push the score towards 1. Each tree sees its own random sample of 256 rows, and its limit is 8, because 2⁸ = 256.

<py-cell id="s4-forest" title="Step 4 · 100 trees" uses="metric_stream" needs="s2-hour,s3-tree">
<script type="text/x-python" data-part="starter">
def forest_scores(rows, trees=100, size=256, seed=1):
    roll = dice(seed)
    grown = [grow(____, 8, roll) for _ in range(trees)]       # each tree gets its own sample
    scores = []
    for row in rows:
        average = mean(path_length(row, t) for t in grown)
        scores.append(____)
    return scores

raw = list(zip(TRAFFIC, LATENCY))
differences = list(zip(against_same_hour(TRAFFIC), against_same_hour(LATENCY)))
for label, rows in [("traffic and latency", raw), ("against the same hour", differences)]:
    scores = forest_scores(rows)
    print(label)
    for hour, name in FAULTS.items():
        print(f"   {name:16} score {scores[hour]:.2f}   place {place(scores, hour)} of {len(rows)}")
</script>
<script type="text/x-python" data-part="solution">
def forest_scores(rows, trees=100, size=256, seed=1):
    roll = dice(seed)
    grown = [grow(sample(rows, size, roll), 8, roll) for _ in range(trees)]       # each tree gets its own sample
    scores = []
    for row in rows:
        average = mean(path_length(row, t) for t in grown)
        scores.append(2 ** (-average / average_path(size)))
    return scores

raw = list(zip(TRAFFIC, LATENCY))
differences = list(zip(against_same_hour(TRAFFIC), against_same_hour(LATENCY)))
for label, rows in [("traffic and latency", raw), ("against the same hour", differences)]:
    scores = forest_scores(rows)
    print(label)
    for hour, name in FAULTS.items():
        print(f"   {name:16} score {scores[hour]:.2f}   place {place(scores, hour)} of {len(rows)}")
</script>
<script type="text/x-python" data-part="check">
_rows = [(k % 17, k % 13) for k in range(299)] + [(500, 500)]
_s = forest_scores(_rows, trees=20)
assert len(_s) == 300, f"300 rows need 300 scores. You returned {len(_s)}."
assert all(0 < x < 1 for x in _s), f"Every score lies between 0 and 1, and yours reach {max(_s):.2f}. Is there a minus in the exponent? 2 ** (-average / average_path(size))"
assert _s[299] == max(_s), "The point (500, 500) is far from all others and should have the highest score. A short path must give a HIGH score."
_real_sample, _asked = sample, []
def sample(rows, size, roll):
    _asked.append(size)
    return _real_sample(rows, size, roll)
forest_scores(_rows, trees=3)
sample = _real_sample
assert _asked == [256, 256, 256], f"Each of the 3 trees should get its own sample(rows, size, roll) with 256 rows. Your code asked for samples of these sizes: {_asked}."
</script>
<div data-hint><code>sample(rows, size, roll)</code> returns <code>size</code> random rows.</div>
<div data-hint><code>2 ** (-average / average_path(size))</code>. The minus turns "few cuts" into "high score".</div>
</py-cell>

On the raw numbers the forest finds A and B, at places 1 and 2. It caught B without knowing the time, because 215 ms with so little traffic is a lonely point. But C is at place 317 of 336: traffic 120 with latency 130 sits in the middle of the night crowd. Against the same hour, all three are on top: C first, then A, then B. The forest did not get smarter. Its input did.

## Break it

<break-it id="b1">

**Experiment 1: nine readings and a monster.** A sensor sends 10, 11, 9, 10, 10, 11, 9, 10, and then one million. Your alarm is "z above 3".

<predict-q id="b1-p" kind="choice">

What is the z-score of the million?

- Above 100,000
- About 30
- <span data-correct>Below 3</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a value that hides itself" uses="metric_stream">
<script type="text/x-python" data-part="starter">
calm = [10, 11, 9, 10, 10, 11, 9, 10]
for last in (30, 1000, 1_000_000):
    values = calm + [last]
    print(f"last value {last:>9,}: z {z_scores(values)[-1]:.2f}   robust z {robust_z(values)[-1]:,.1f}")

values = calm + [30, 1_000_000]
print(f"30, next to a million: z {z_scores(values)[-2]:.2f}   robust z {robust_z(values)[-2]:.1f}")
</script>
</py-cell>

<div slot="why">

**2.67, whatever the last value is.** The monster is inside the standard deviation that measures it. With `n` values no z-score can exceed (n − 1) ÷ √n, which for 9 is 2.67. With fewer than 11 values, an alarm at 3 can never fire.

And it hides others. Beside the million, the 30 gets a z of −0.32. This is the [[masking effect|masking-effect]]: one large fault makes the next one invisible. The median and the MAD do not care: 13.5 for the 30 alone, and still 13.5 next to the million.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: nothing is wrong.** We remove the three faults and give the clean two weeks to the same forest. A setting says "about 1% of the hours are anomalies", so it flags the top 3.

<predict-q id="b2-p" kind="number" answer="3">

How many hours does it flag?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a clean stream" uses="metric_stream">
<script type="text/x-python" data-part="starter">
def differences(traffic, latency):
    return list(zip(against_same_hour(traffic), against_same_hour(latency)))

for label, rows in [("with faults", differences(TRAFFIC, LATENCY)), ("clean", differences(CLEAN_TRAFFIC, CLEAN_LATENCY))]:
    scores = forest_scores(rows)
    print(label, " top 3:", [(clock(i), round(scores[i], 2)) for i in top(scores, 3)])

r = robust_z(against_same_hour(CLEAN_LATENCY))
print("largest robust z in the clean stream:", round(max(abs(x) for x in r), 1))
</script>
</py-cell>

<div slot="why">

**3, and all three are normal hours.** "The oddest 1%" exists in every data set. A forest ranks. It does not know whether anything is wrong.

Its number does not save you either. The oddest clean hour scores 0.71, and the slow night, a real fault, scored 0.71 too. A score says "odd among these rows", so it cannot be compared between two data sets. The robust z has a unit, typical distances, and the largest one in the clean stream is 2.7. A limit of 3.5 stays silent here.

</div>
</break-it>

## In real models

What we expect to last:

- **Context first.** Remove what everybody expects (the hour, the weekday, the traffic, the growth) and look at the rest. A simple score on a good difference beat a forest on raw numbers.
- **One metric, clear unit: robust z. Many columns together: a forest.** The forest needs no scaling and no labels, and a random cut does not care about units.
- **A score is not an incident.** An anomaly is unusual. Whether it is bad is another question. A record sales day is an anomaly.
- **With labels, use them.** Once many incidents are tagged, a classifier may do better on faults of those kinds. The detector stays for the kind nobody has tagged.

<right-now checked="2026-12-26">

**Tools you may meet.** Read on their pages on 26 December 2026, not run here.

- **scikit-learn 1.10**: `IsolationForest(n_estimators=100, max_samples='auto', contamination='auto', …)`. `'auto'` means at most 256 rows per tree. Watch the sign: in `score_samples` "the lower, the more abnormal", the opposite of the paper and of this lesson. `predict` returns −1 for an outlier. A number for `contamination` sets the share of the training rows to flag, as in Experiment 2.
- **Prometheus** has `stddev_over_time` and `quantile_over_time`. `mad_over_time` is experimental and needs a feature flag.

Sources: [IsolationForest](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html) · [Prometheus query functions](https://prometheus.io/docs/prometheus/latest/querying/functions/)

</right-now>

AI systems have the same streams: tokens per request, cost per customer, share of refused answers, length of a tool loop. A customer whose agent runs in circles is a point far out in (requests, tokens per request), long before the bill arrives. Customers differ, so subtract each customer's own usual first. The answers themselves need other tools: see [quality monitoring and drift](#/l/12-production/quality-monitoring-and-drift).

**What to do with this as an engineer**

1. Write down what each metric depends on, and subtract it.
2. Start with a robust z on the difference. Replay the last months and count the alarms.
3. Add a forest when single metrics look fine and their combination does not.
4. Let detectors open a ticket or fill a dashboard. Wake people for [symptoms that users feel](#/l/12-production/alerts-worth-waking-for).
5. Keep every alarm with a label, useful or not. That is your first test set.

## Go deeper

### Where the score comes from

A tree of random cuts is built like a binary search tree with random keys. For those the average depth of a failed search is known, and the paper borrows the formula:

`c(n) = 2 (ln(n − 1) + 0.5772) − 2 (n − 1) / n`

For 256 points this is 10.2 cuts. The score divides the average path by it and puts the result into `2 ** (-x)`. So path 0 gives 1, path 10.2 gives 0.5, and a very long path goes towards 0. The paper's reading: very close to 1 means "definitely anomalies", much smaller than 0.5 is "quite safe" to call normal, and if everything is near 0.5 the sample has no clear anomaly.

Our data shows the limits of that reading. The slow night scored 0.71, and so did a normal hour of the clean stream. Use the order of the scores, and set the limit by replaying your own past.

### Why a small sample is better

In most of machine learning more data helps. Here each tree gets only 256 rows, and that is on purpose. In a big crowd a faulty point near the edge has many neighbours and needs many cuts. In a thin sample it stands alone sooner. And when a hundred similar faults form a clump of their own, they protect each other: masking again. A small sample holds only a few of them. The authors report one made-up data set of 4,096 points where the quality measure, 0.5 for guessing and 1 for perfect, was 0.67 with all rows and 0.91 with 128 per tree.

It is cheap, too. The work of training depends on the number of trees and the sample size, not on how many rows you own.

### Exercise: a detector that knows only the past

Step 2 used the median of all 14 days, tomorrow included. That is fine for a report about last month. A live alarm at day 9 knows days 0 to 8. This detector walks through the stream. For each hour it compares with the same hour of the last 7 days, and only then adds the value to its memory. It asks for at least 5 days before it judges.

One question decides how it behaves: does a flagged value enter the memory?

<py-cell id="d1-past" title="Exercise · walk forward" uses="metric_stream">
<script type="text/x-python" data-part="starter">
def live_alarms(values, limit=5.0, learn_from_alarms=False):
    memory, alarms = {h: [] for h in range(24)}, []
    for i, v in enumerate(values):
        seen = ____                                    # the last 7 values of this hour of the day
        odd = False
        if len(seen) >= 5:
            m = median(seen)
            spread = max(5.0, median(abs(x - m) for x in seen) / 0.6745)     # never below 5 ms
            odd = abs(v - m) / spread > limit
        if odd:
            alarms.append(i)
        if ____:                                       # may this value enter the memory?
            memory[i % 24].append(v)
    return alarms

print("faults:", [clock(i) for i in live_alarms(LATENCY)])
print("clean: ", [clock(i) for i in live_alarms(CLEAN_LATENCY)])

slower = [v + (60 if i >= 240 else 0) for i, v in enumerate(CLEAN_LATENCY)]     # 60 ms slower from day 10 on
for learn in (False, True):
    alarms = live_alarms(slower, learn_from_alarms=learn)
    print("learn from alarms:", learn, "  alarms on days 10 to 13:", [sum(i // 24 == d for i in alarms) for d in range(10, 14)])
</script>
<script type="text/x-python" data-part="solution">
def live_alarms(values, limit=5.0, learn_from_alarms=False):
    memory, alarms = {h: [] for h in range(24)}, []
    for i, v in enumerate(values):
        seen = memory[i % 24][-7:]                     # the last 7 values of this hour of the day
        odd = False
        if len(seen) >= 5:
            m = median(seen)
            spread = max(5.0, median(abs(x - m) for x in seen) / 0.6745)     # never below 5 ms
            odd = abs(v - m) / spread > limit
        if odd:
            alarms.append(i)
        if learn_from_alarms or not odd:               # may this value enter the memory?
            memory[i % 24].append(v)
    return alarms

print("faults:", [clock(i) for i in live_alarms(LATENCY)])
print("clean: ", [clock(i) for i in live_alarms(CLEAN_LATENCY)])

slower = [v + (60 if i >= 240 else 0) for i, v in enumerate(CLEAN_LATENCY)]     # 60 ms slower from day 10 on
for learn in (False, True):
    alarms = live_alarms(slower, learn_from_alarms=learn)
    print("learn from alarms:", learn, "  alarms on days 10 to 13:", [sum(i // 24 == d for i in alarms) for d in range(10, 14)])
</script>
<script type="text/x-python" data-part="check">
_flat = [100] * 24 * 12
_one = list(_flat); _one[24 * 8 + 3] = 200
assert live_alarms(_one) == [24 * 8 + 3], f"Twelve flat days with one jump at hour 195 should give exactly that alarm. Yours are {live_alarms(_one)[:5]}. Read the memory of the same hour of the day: memory[i % 24][-7:]."
assert live_alarms([100 + 20 * (i % 24) for i in range(24 * 12)]) == [], "Twelve equal days with a daily rhythm hold nothing odd, and yours raises alarms. Compare hour i with the memory of its own time of day: memory[i % 24]."
_up = [100 + (100 if i >= 24 * 6 else 0) for i in range(24 * 14)]
_never, _learns = live_alarms(_up), live_alarms(_up, learn_from_alarms=True)
assert len(_never) == 24 * 8, f"The level jumps on day 6 and stays. A detector that keeps alarms out of its memory never gets used to it: 192 alarms. Yours has {len(_never)}. A value enters when it is not odd, or when learn_from_alarms is True."
assert 0 < len(_learns) < 24 * 8, f"With learn_from_alarms=True the alarms should stop after some days. Yours has {len(_learns)}."
</script>
<div data-hint>Hour <code>i</code> has the time of day <code>i % 24</code>. Its memory is a list, and the last seven are <code>[-7:]</code>.</div>
<div data-hint><code>if learn_from_alarms or not odd:</code></div>
</py-cell>

It finds the three faults and adds one false alarm, at midnight of day 5, where it has only 5 values to go by. Then the world changes: a new version makes everything 60 ms slower for good.

- **Alarms kept out of the memory:** 16, 16, 18 and 17 alarms on the four days. It will never stop, because it never learns the new normal.
- **Alarms let in:** 16, 12, 10 and 0. On day 13 it is quiet. If the slowness was a fault, the detector has just learned to accept it.

There is no setting that is right for both. Keep alarms out by default, and give a person a button: "this is the new normal, start again from here". A deploy can press the same button.

### Exercise: the price of one alarm rule

On a bell curve, 0.27% of values lie beyond 3 standard deviations. That sounds rare. Count how often you look.

<py-cell id="d2-price" title="Exercise · false alarms a day" uses="metric_stream">
<script type="text/x-python" data-part="starter">
def chance_beyond(limit):
    return math.erfc(limit / math.sqrt(2))          # both sides of a bell curve

def false_alarms_a_day(metrics, limit, in_a_row=1):
    looks = ____                                    # one look per metric and minute
    return looks * ____                             # all of `in_a_row` looks must be beyond the limit

for limit in (3, 4, 5):
    print(f"limit {limit}: one metric {false_alarms_a_day(1, limit):.2g}   200 metrics {false_alarms_a_day(200, limit):.1f}"
          f"   200 metrics, two in a row {false_alarms_a_day(200, limit, 2):.2g}")
</script>
<script type="text/x-python" data-part="solution">
def chance_beyond(limit):
    return math.erfc(limit / math.sqrt(2))          # both sides of a bell curve

def false_alarms_a_day(metrics, limit, in_a_row=1):
    looks = metrics * 24 * 60                       # one look per metric and minute
    return looks * chance_beyond(limit) ** in_a_row # all of `in_a_row` looks must be beyond the limit

for limit in (3, 4, 5):
    print(f"limit {limit}: one metric {false_alarms_a_day(1, limit):.2g}   200 metrics {false_alarms_a_day(200, limit):.1f}"
          f"   200 metrics, two in a row {false_alarms_a_day(200, limit, 2):.2g}")
</script>
<script type="text/x-python" data-part="check">
_one = false_alarms_a_day(1, 3)
assert abs(_one - 1440 * chance_beyond(3)) < 1e-6, f"One metric is looked at 1,440 times a day, each with a chance of 0.0027: about 3.9 false alarms. Yours gives {_one:.4g}."
assert abs(false_alarms_a_day(200, 3) - 200 * _one) < 1e-6, "200 metrics give 200 times as many looks."
_two = false_alarms_a_day(1, 3, 2)
assert abs(_two - 1440 * chance_beyond(3) ** 2) < 1e-9, f"Two in a row: multiply the chance by itself, chance ** in_a_row. That gives {1440 * chance_beyond(3) ** 2:.4f}. Yours gives {_two:.4g}."
</script>
<div data-hint>A day has 24 × 60 minutes. Every metric is looked at in each.</div>
<div data-hint>The chance that two independent looks are both beyond the limit is the chance times itself: <code>chance_beyond(limit) ** in_a_row</code>.</div>
</py-cell>

Limit 3 on 200 metrics means 778 false alarms on a day when nothing is wrong. Limit 4 leaves 18. "Two in a row" takes limit 3 down to 2.1.

Do not trust the last number. It assumes that each minute is independent, and a slow minute is usually followed by another. Real values also have thicker tails than a bell curve. So the sums give you the order of size, and a replay of your own past gives you the number. Waiting has a price as well: Google's SRE workbook does not recommend such durations for alerts on service goals, because a total outage waits as long as a small one.

A low [[base rate|base-rate]] does the rest. With 3 real faults among 336 hours, a detector that finds all 3 and flags 1% of the normal hours adds 3 false alarms: a [precision](#/l/1-neural-networks/metrics-precision-recall) of 50%. With 3 faults a year, the same 1% buries them.

### Which detector, when

| Situation | Start with |
|---|---|
| A limit is known: disk 90% full, error budget gone | A fixed limit. No model needed |
| One metric with a daily or weekly rhythm | Robust z on the difference from the same hour |
| One metric with a trend, too | Difference from a forecast, with the range of its past misses |
| Several columns whose combination matters | Isolation forest, on differences |
| A clean sample of normal exists | Novelty detection: fit on normal only, score the new |
| Labelled faults of a kind that returns | A classifier |

The forest has a blind spot of its own: its cuts are straight and look at one column at a time. When two columns always move together, a point that breaks the pattern but stays inside both ranges is hard to isolate. Fault C had a simpler reason: the column that made it odd, the time of day, was missing.

### Common bugs

| What you see | Likely cause | What to do |
|---|---|---|
| Never an alarm | Too few values for the limit, or the fault is inside its own standard deviation | Median and MAD, and more history |
| Division by zero, or huge scores on a flat metric | The MAD is 0 when over half of the values are equal | A smallest spread, as the 5 ms in the exercise |
| Alarms every Monday or at every clock change | The context lacks the weekday or the shift | Add it to the comparison |
| Always the same number of alarms | A fixed share is flagged | A limit from replayed history |
| All results upside down after a library change | The sign: high is odd here, low is odd in scikit-learn | Test with one planted fault |
| Alarms never stop after a deploy | The memory leaves flagged values out | Restart the memory at a deploy |

### Testing without labels

You rarely have enough real faults. So plant some, as this page did: take a calm month, add a spike, a slow night, a slow climb, a metric that freezes, and count what is found and what else is flagged. Keep the planted faults as a test in your pipeline. It shows which kinds you can see. It does not show how often they happen. And planted faults are the ones you thought of.

### Harder exercises

1. Add the hour of the day as a third column to the raw forest, instead of taking differences. C climbs from place 317 to place 3 or 4 (we tried seeds 1 to 4). Which normal hours are now ahead of it, and why does the difference still do better?
2. Freeze a metric: set `LATENCY[240:252]` to 180. Which of the detectors notices, and what other column would show it at once?
3. Change `size` to 32 and to 336 in Step 4 (set the limit to 5 and to 9). What happens to the places of A, B and C?

### Interview questions

**How would you detect anomalies in 5,000 service metrics?**
Remove the known pattern first: same hour, same weekday, trend. Robust z on the rest, with a limit from a replay, because at this number even rare false alarms are many. Group alarms by service, page only on symptoms, and send the rest to a dashboard. A forest for a few combinations per service.

**How does an isolation forest work, and why does it need no scaling?**
Random cuts on random columns until a point is alone. The average number of cuts over many trees becomes a score. A cut falls between the smallest and the largest value of its own column, so units do not matter. It is weak on patterns between columns.

**Your detector was silent during an outage. Name three reasons.**
The fault inflated its own standard deviation. The value was normal without its context, such as daytime latency at night. Or the detector had slowly learned the fault as the new normal.

**What does contamination = 0.01 do?**
It sets the limit so that about 1% of the training rows are flagged, whether or not anything is wrong. It is a budget for attention, not a finding.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An hour at 3 am has a latency that is normal for the afternoon. Why does a plain z-score miss it, and what do you change?

<div slot="answer">

The z-score compares with all hours, and the standard deviation is mostly the difference between day and night. Subtract the usual value of the same hour first, then score the difference. In the lesson the score went from 1.0 to 11.0.

</div>
</recall-q>
<recall-q id="r2">

How does an isolation forest turn random cuts into a score, and what does 0.5 mean?

<div slot="answer">

It counts the random cuts until a point is alone, averages over many trees, divides by the average for ordinary points and puts it into 2 to the minus x. 0.5 means that the point needs as many cuts as an ordinary one. Closer to 1 means fewer cuts, so odder.

</div>
</recall-q>
<recall-q id="r3">

Among nine readings one is a million, and the alarm "z above 3" stays silent. Why, and what is the cure?

<div slot="answer">

The value inflates the standard deviation that measures it. With 9 values no z-score can exceed 2.67. Use the median and the median absolute deviation, which one wild value cannot move.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="isolation-forest-paper,nist-detection-of-outliers,sklearn-isolation-forest,sklearn-outlier-detection,prometheus-query-functions"></res-list>
