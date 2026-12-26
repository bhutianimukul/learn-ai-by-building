---
id: 1-neural-networks/clustering
title: Classical ML 6: clustering
build: K-means with its running cost, several starts, a way to choose k, and two experiments in which it gives you a neat and wrong answer.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors"]
widget: clustering
sources:
  - Hastie, Tibshirani and Friedman, The Elements of Statistical Learning (book page) | https://hastie.su.domains/ElemStatLearn/ | 2nd edition, 12th printing 2017
  - scikit-learn user guide, Clustering | https://scikit-learn.org/stable/modules/clustering.html | opened 2026-12-26
  - scikit-learn, KMeans | https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html | opened 2026-12-26
  - scikit-learn, silhouette_score | https://scikit-learn.org/stable/modules/generated/sklearn.metrics.silhouette_score.html | opened 2026-12-26
  - Arthur and Vassilvitskii, k-means++, The Advantages of Careful Seeding | https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf | 2007
  - Tibshirani, Walther and Hastie, Estimating the Number of Clusters in a Data Set Via the Gap Statistic | https://doi.org/10.1111/1467-9868.00293 | 2001
  - Tamkin et al., Clio, Privacy-Preserving Insights into Real-World AI Use | https://arxiv.org/abs/2412.13678 | 2024-12-18
---

You run an API and want to know what kinds of customers you have. Nobody has labelled them. [[Clustering|clustering]] sorts rows into groups by how near they are to each other, with no labels at all. It is easy to run and it always answers. That is the problem: it also answers when there are no groups. Here you build it, choose the number of groups, and learn what the answer does not prove.

### What runs on this page

- **Made-up accounts.** 160 customers, each with the number of calls per day and the share of those calls made at night. We planted four kinds, so we can check the result. In real data there is no such list.
- **Plain Python**, and no language model. Everything is computed on this page.

## Predict

Three accounts, and the straight-line distance between them:

| Account | Calls per day | Share at night |
|---|---|---|
| A | 200 | 0.10 |
| B | 230 | 0.90 |
| C | 240 | 0.12 |

<predict-q id="p-near" kind="choice">

A works by day, and so does C. B works at night. Which one is nearer to A, by plain distance on these numbers?

- C, since both work by day
- <span data-correct>B, the night worker</span>
- They are equally far

<div slot="reveal">

**B**, at a distance of 30.01. C is at 40.00. The night share runs from 0 to 1, so even the largest possible difference adds almost nothing next to 30 or 40 calls. Distance does not know what your columns mean. It only sees the size of the numbers.

</div>
</predict-q>

## Play

Each dot is an account. A line ties it to the centre of its cluster, so many long lines mean a poor fit. The total of the squared lengths is the **inertia**, the cost that k-means tries to lower.

1. Four clusters, start **1**. Then start **2** and start **10**. Same data, same k. What changes?
2. Raise **k** step by step. Does the inertia ever go up? What does the silhouette do?
3. Switch the units to **raw**. Along which direction are the accounts cut now?
4. Switch the data to **no groups**. Would you have noticed?

<cluster-bench id="bench"></cluster-bench>

The player runs your setting round by round.

<flow-player flow="rounds-of-k-means" input-from="#bench" title="K-means on your setting, one round at a time"></flow-player>

## The idea

[[K-means|k-means]] repeats two steps until nothing changes: give every row to its nearest centre, then move every centre to the average of its rows, its [[centroid]]. If you did [the search index lesson](#/l/9-rag/ivf), you know this loop. There it only had to cut a map into handy pieces, and any reasonable cut would do. Here you want to *believe* the pieces. That needs four more things.

### 1. A cost

For each row, take the squared distance to its own centre. Add them all up. This is the [[inertia]]. Low means that rows sit close to their centres.

Take the values 1, 2, 9 and 10. With centres at 1.5 and 9.5 each value is 0.5 away, so the inertia is 4 × 0.25 = 1. With a single centre at 5.5 it is 20.25 + 12.25 + 12.25 + 20.25 = 65.

<predict-q id="i-zero" kind="number" answer="0">

The same four values with four clusters. What is the best possible inertia?

<div slot="reveal">

**0.** Every value is its own centre. So more clusters always look better by this number, up to a useless perfect score. Inertia compares two results with the *same* k. It cannot choose k for you.

</div>
</predict-q>

### 2. Fair units

K-means knows nothing but distance, and you saw what distance does with calls and shares. So bring each column to the same scale first: subtract its average and divide by its typical distance from the average. This is [[standardising|standardise]].

It is a decision and not a neutral cleaning step. It says "both columns matter equally". If you have a reason to weigh one more, multiply it.

### 3. More than one start

K-means starts from random rows and walks downhill. It stops where no single move helps, and that need not be the best place. The remedy is simple: run it several times and keep the lowest inertia.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Left: a good result, one centre in each of three groups. Right: stuck, one centre sits between two groups and two centres share one group.">
  <text x="20" y="26" font-size="18">good</text>
  <circle class="ink" cx="50" cy="60" r="20"/><circle class="ink" cx="150" cy="60" r="20"/><circle class="ink" cx="100" cy="130" r="20"/>
  <path class="ink hl" d="M44 60 h12 M50 54 v12 M144 60 h12 M150 54 v12 M94 130 h12 M100 124 v12"/>
  <text x="250" y="26" font-size="18">stuck</text>
  <circle class="ink" cx="280" cy="60" r="20"/><circle class="ink" cx="380" cy="60" r="20"/><circle class="ink" cx="330" cy="130" r="20"/>
  <path class="ink no" d="M324 60 h12 M330 54 v12 M316 130 h12 M322 124 v12 M332 130 h12 M338 124 v12"/>
  <text x="20" y="180" font-size="17" class="soft">no centre can leave its rows, so it stays like this</text>
</svg>
</figure>

### 4. A score that can go down

To choose k you need a number that does not simply improve with every cluster. The [[silhouette]] asks each row: how far is my own cluster, on average, and how far is the next one?

`score = (next − own) / the larger of the two`

A row with an average distance of 1 to its own cluster and 4 to the next gets (4 − 1) / 4 = 0.75. Near 1 is a clear member. Near 0 stands on a border. Below 0 is nearer to another cluster than to its own. The average over all rows scores the whole result.

## Code along

Already loaded: `ACCOUNTS`, the 160 rows, and `assign(rows, centres)` with the number of the nearest centre for every row. Also `centre_of(rows)`, the average of some rows, `inertia(rows, centres, labels)` and `pick_rows(rows, k, seed)`, which picks k random rows.

### Step 1: one scale

<py-cell id="s1-scale" title="Step 1 · bring the columns to one scale" uses="four_kinds">
<script type="text/x-python" data-part="starter">
import math

def standardise(rows):
    columns = []
    for column in zip(*rows):
        average = sum(column) / len(column)
        typical = math.sqrt(sum((v - average) ** 2 for v in column) / len(column))
        columns.append([____ for v in column])       # average 0, typical distance 1
    return list(zip(*columns))

scaled = standardise(ACCOUNTS)
for raw, new in list(zip(ACCOUNTS, scaled))[::40]:
    print(raw, "->", tuple(round(v, 2) for v in new))
</script>
<script type="text/x-python" data-part="solution">
import math

def standardise(rows):
    columns = []
    for column in zip(*rows):
        average = sum(column) / len(column)
        typical = math.sqrt(sum((v - average) ** 2 for v in column) / len(column))
        columns.append([(v - average) / typical for v in column])       # average 0, typical distance 1
    return list(zip(*columns))

scaled = standardise(ACCOUNTS)
for raw, new in list(zip(ACCOUNTS, scaled))[::40]:
    print(raw, "->", tuple(round(v, 2) for v in new))
</script>
<script type="text/x-python" data-part="check">
_t = standardise([(0, 10), (4, 30)])
assert abs(sum(c for c, _ in _t)) < 1e-9, f"The average of each new column should be 0. The first column of your result: {[c for c, _ in _t]}. Subtract the average first, in brackets."
assert _t == [(-1.0, -1.0), (1.0, 1.0)], f"The rows (0, 10) and (4, 30) should become (-1, -1) and (1, 1). Yours: {_t}. Divide by the typical distance."
</script>
<div data-hint>Two operations: subtract <code>average</code>, then divide by <code>typical</code>.</div>
<div data-hint><code>(v - average) / typical</code>. The brackets matter.</div>
</py-cell>

Calls have a typical distance of 244 and the night share one of 0.30. After this step both have 1.

### Step 2: the loop, with its cost

<py-cell id="s2-run" title="Step 2 · k-means, and what each round is worth" uses="four_kinds" needs="s1-scale">
<script type="text/x-python" data-part="starter">
def run(rows, k, seed=1):
    centres, labels, bills = pick_rows(rows, k, seed), None, []
    for _ in range(100):                             # a limit, so that a mistake cannot loop for ever
        new = assign(rows, centres)
        if ____:                                     # nobody changed sides: finished
            break
        labels = new
        for c in range(k):
            mine = [row for row, label in zip(rows, labels) if ____]
            if mine:                                 # a centre without rows stays where it is
                centres[c] = centre_of(mine)
        bills.append(inertia(rows, centres, labels))
    return centres, labels, bills

centres, labels, bills = run(scaled, 4)
print("inertia after each round:", [round(b, 1) for b in bills])
print("sizes:", [labels.count(c) for c in range(4)])
</script>
<script type="text/x-python" data-part="solution">
def run(rows, k, seed=1):
    centres, labels, bills = pick_rows(rows, k, seed), None, []
    for _ in range(100):                             # a limit, so that a mistake cannot loop for ever
        new = assign(rows, centres)
        if new == labels:                            # nobody changed sides: finished
            break
        labels = new
        for c in range(k):
            mine = [row for row, label in zip(rows, labels) if label == c]
            if mine:                                 # a centre without rows stays where it is
                centres[c] = centre_of(mine)
        bills.append(inertia(rows, centres, labels))
    return centres, labels, bills

centres, labels, bills = run(scaled, 4)
print("inertia after each round:", [round(b, 1) for b in bills])
print("sizes:", [labels.count(c) for c in range(4)])
</script>
<script type="text/x-python" data-part="check">
assert len(bills) > 1, "The loop stopped after one round or less. It should stop only when the new labels equal the old ones."
_c, _l, _b = run([(1.0,), (2.0,), (9.0,), (10.0,)], 2)
assert sorted(_c) == [(1.5,), (9.5,)], f"The values 1, 2, 9 and 10 should end with centres at 1.5 and 9.5. Yours: {sorted(_c)}. Each centre is the average of the rows with its own number: label == c."
assert abs(_b[-1] - 1) < 1e-9, f"Their inertia should end at 1, as in the text. Yours: {_b[-1]}."
assert [round(b, 1) for b in bills] == [71.6, 42.1, 36.7], f"The accounts should give 71.6, 42.1, 36.7. Yours: {[round(b, 1) for b in bills]}."
</script>
<div data-hint>Finished means that the new labels are the same as the last ones.</div>
<div data-hint>The rows of centre c are those with <code>label == c</code>.</div>
</py-cell>

Inertia falls from 71.6 to 42.1 to 36.7, and then nothing moves. The groups have 60, 45, 30 and 25 accounts. That is what we planted, account by account.

### Step 3: do not trust one start

<py-cell id="s3-starts" title="Step 3 · twelve starts, keep the best" uses="four_kinds" needs="s1-scale,s2-run">
<script type="text/x-python" data-part="starter">
def best(rows, k, starts=10):
    runs = [run(rows, k, seed) for seed in range(1, starts + 1)]
    return min(runs, key=lambda r: ____)             # r is (centres, labels, bills)

ends = [run(scaled, 4, seed)[2][-1] for seed in range(1, 13)]
print("twelve starts:", [round(e, 1) for e in ends])
print("best of ten:", round(best(scaled, 4)[2][-1], 1))
</script>
<script type="text/x-python" data-part="solution">
def best(rows, k, starts=10):
    runs = [run(rows, k, seed) for seed in range(1, starts + 1)]
    return min(runs, key=lambda r: r[2][-1])         # r is (centres, labels, bills)

ends = [run(scaled, 4, seed)[2][-1] for seed in range(1, 13)]
print("twelve starts:", [round(e, 1) for e in ends])
print("best of ten:", round(best(scaled, 4)[2][-1], 1))
</script>
<script type="text/x-python" data-part="check">
_got, _want = best(scaled, 6)[2][-1], min(run(scaled, 6, s)[2][-1] for s in range(1, 11))
assert abs(_got - _want) < 1e-9, f"With k = 6 the lowest final inertia of ten starts is {_want:.2f}. Yours: {_got:.2f}. Compare the runs by their LAST bill: r[2][-1]."
</script>
<div data-hint>The bills are the third part of a run: <code>r[2]</code>.</div>
<div data-hint>What counts is the cost at the end, the last bill: <code>r[2][-1]</code>.</div>
</py-cell>

Ten of twelve starts end at 36.7. Start 2 ends at **82.4** and start 10 at **84.7**, more than twice the cost. Over 50 starts, 35 found the best result. A bad start does not announce itself. You see it only next to a better one.

### Step 4: which k?

<py-cell id="s4-choose" title="Step 4 · inertia and silhouette, side by side" uses="four_kinds" needs="s1-scale,s2-run,s3-starts">
<script type="text/x-python" data-part="starter">
import math

def silhouette(rows, labels):
    groups = {c: [row for row, label in zip(rows, labels) if label == c] for c in set(labels)}
    total = 0
    for row, label in zip(rows, labels):
        if len(groups[label]) == 1:
            continue                                 # alone in its cluster: counts as 0
        far = {c: sum(math.dist(row, other) for other in group) for c, group in groups.items()}
        own = far[label] / (len(groups[label]) - 1)  # not counting itself
        nearest = min(far[c] / len(groups[c]) for c in groups if c != label)
        total += ____                                # the score from the text
    return total / len(rows)

for k in range(2, 8):
    centres, labels, bills = best(scaled, k)
    score = silhouette(scaled, labels)
    print(f"k {k}  inertia {bills[-1]:6.1f}  silhouette {score:.3f}  " + "#" * round(40 * score))
</script>
<script type="text/x-python" data-part="solution">
import math

def silhouette(rows, labels):
    groups = {c: [row for row, label in zip(rows, labels) if label == c] for c in set(labels)}
    total = 0
    for row, label in zip(rows, labels):
        if len(groups[label]) == 1:
            continue                                 # alone in its cluster: counts as 0
        far = {c: sum(math.dist(row, other) for other in group) for c, group in groups.items()}
        own = far[label] / (len(groups[label]) - 1)  # not counting itself
        nearest = min(far[c] / len(groups[c]) for c in groups if c != label)
        total += (nearest - own) / max(own, nearest)     # the score from the text
    return total / len(rows)

for k in range(2, 8):
    centres, labels, bills = best(scaled, k)
    score = silhouette(scaled, labels)
    print(f"k {k}  inertia {bills[-1]:6.1f}  silhouette {score:.3f}  " + "#" * round(40 * score))
</script>
<script type="text/x-python" data-part="check">
_s = silhouette([(0.0,), (1.0,), (4.0,), (5.0,)], [0, 0, 1, 1])
assert _s <= 1, f"A silhouette is never above 1. Yours: {_s:.2f}. Divide by the larger of the two distances."
assert _s > 0, "These two pairs are well separated, so the score must be positive. It is next minus own, not own minus next."
assert abs(_s - (3.5 / 4.5 + 2.5 / 3.5) / 2) < 1e-9, f"The values 0, 1 | 4, 5 should score 0.746. Yours: {_s:.3f}. Divide by max(own, nearest)."
</script>
<div data-hint>In the text: next minus own, divided by the larger of the two.</div>
<div data-hint><code>(nearest - own) / max(own, nearest)</code></div>
</py-cell>

| k | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|
| inertia | 175.2 | 88.8 | 36.7 | 30.0 | 25.7 | 22.7 |
| silhouette | 0.450 | 0.543 | **0.653** | 0.543 | 0.469 | 0.421 |

Inertia keeps falling. With one cluster it is 320. But look at *how* it falls: every step up to 4 saves at least 52, and the step from 4 to 5 saves 6.7. This bend is called the **elbow**. The silhouette has its peak at the same place. Two signs agree, so 4 is a good choice here.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 196" role="img" aria-label="Inertia against k: a steep fall until 4, then almost flat. The bend is the elbow.">
  <path class="ink" d="M30 14 L30 150 L286 150"/>
  <path class="ink" d="M44 22 L82 80 L120 114 L158 135 L196 138 L234 140 L272 141"/>
  <path class="ink hl" d="M150 122 q18 -12 24 8 q2 18 -14 20 q-18 0 -12 -20"/>
  <text x="172" y="112" font-size="18">the elbow</text>
  <text x="38" y="180" font-size="17" class="soft">k: 1   2   3   4   5   6   7</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: forget the units.** The same accounts, the same k, the best of ten starts. Once with the raw numbers and once standardised. `matched` counts the accounts that sit in a cluster where their own planted kind is the most common one.

<predict-q id="b1-p" kind="choice">

What will the silhouette say about the raw result?

- Close to 0: it will warn us
- <span data-correct>A respectable value: the clusters are clean, only not about what we wanted</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · raw against standardised" uses="four_kinds">
<script type="text/x-python" data-part="starter">
per_thousand = [(calls, night * 1000) for calls, night in ACCOUNTS]

for name, rows in (("raw", ACCOUNTS), ("standardised", standardise(ACCOUNTS)), ("raw, night per thousand", per_thousand)):
    centres, labels, cost = best_of(rows, 4)         # the finished version of steps 2 and 3
    print(f"{name}: {matched(labels, KINDS)} of 160 matched, silhouette {silhouette(rows, labels):.3f}")
    print("   centres:", sorted(tuple(round(v, 2) for v in c) for c in centres))
</script>
</py-cell>

<div slot="why">

With raw units only **107 of 160** match. The centres stand at 157, 312, 655 and 792 calls: the accounts were cut into four slices by calls, and day and night workers were mixed. The silhouette is **0.560**, a decent value. It measures how clean the slices are, in the same raw distances that caused the mistake. It cannot know that you cared about the night. Standardised, all 160 match and the silhouette is **0.653**, as in the table for k = 4.

The third line is the same data with the night share written per thousand in place of 0 to 1. All 160 match again. Nothing about the customers changed, only a unit. **If a change of units can change your clusters, the units are part of your result.** Write them down with it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: there is nothing to find.** 160 points, spread evenly and at random over a square. No groups were planted. We run the same procedure and let the silhouette choose k.

<predict-q id="b2-p" kind="choice">

What do you get?

- Silhouettes near 0 for every k
- One giant cluster and a few stray points
- <span data-correct>Clusters of similar size, and a silhouette of about 0.4 with a peak</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · clusters in pure noise" uses="four_kinds">
<script type="text/x-python" data-part="starter">
even = noise(1)                                      # 160 random points in a square
for k in range(2, 7):
    centres, labels, cost = best_of(even, k)
    print(f"k {k}  inertia {cost:5.1f}  silhouette {silhouette(even, labels):.3f}  sizes {sorted(labels.count(c) for c in range(k))}")
</script>
</py-cell>

<div slot="why">

The silhouette even has a peak, **0.412 at k = 4**, with clusters of 33, 34, 43 and 50 points. In a slide it would look like a discovery: "we have four types of customers". It is a square cut into four pieces.

K-means does not search for groups. It divides whatever you give it, the way a pizza cutter does not look for natural slices. A result alone never proves that groups exist. You need something to compare it with: the same procedure on data that has none. You build that comparison in Go deeper. For now, remember the size: about 0.4 can come from nothing, and our real groups had 0.653.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**Anthropic's Clio** groups conversations with its assistant, so that a team can see what people use it for without reading single conversations. <claim-tag kind="documented"></claim-tag> The paper from December 2024 describes the steps: a model summarises each conversation, the summary becomes a vector of 768 numbers, k-means groups the vectors, and a model gives each group a title and a description after reading samples.

Two sentences in it are worth more than the pipeline:

- K-means "works surprisingly well for identifying neighborhoods in what is fundamentally a continuous manifold of conversation types, rather than discrete, well-separated clusters". In plain words: the authors know that there are no natural borders, and use the pieces as neighbourhoods.
- The number of clusters "is a key parameter that we adjust based on the size of the dataset". It can be many thousands. It is a setting and not a finding.

Source: [Clio](https://arxiv.org/abs/2412.13678), sections 2 and G.

**scikit-learn's `KMeans`** starts from `k-means++` by default and then runs only **one** start, because `n_init='auto'` means 1 for that method and 10 for random starts.

</right-now>

**Where you will use this as an AI engineer**

1. **Reading a pile of user questions.** Turn each into an [embedding](#/l/0-start/embeddings-map), cluster, and read ten from each group. The clusters are a reading plan. The findings come from the reading.
2. **Finding what your test set misses.** Cluster real traffic and count your test questions per cluster. An empty cluster is a question worth asking.
3. **Search indexes**, where the pieces only have to be handy: [IVF](#/l/9-rag/ivf).

**Before you show clusters to anybody**

- Say which columns went in, and in which units.
- Give the size of each cluster and three real rows from it, not only a name. A name makes a group look more real than it is.
- Say what you would do differently for two groups. If the answer is nothing, you need fewer groups or none.

## Go deeper

### Why the cost never goes up

Each round has two steps, and neither can raise the inertia.

**Assigning.** Each row moves to its nearest centre or stays. Its own squared distance gets smaller or stays the same. So does the sum.

**Moving the centre.** Why is the *average* the best place? Take rows $x_1 \dots x_n$ on a line and a centre $c$. The cost is $\sum (x_i - c)^2$. Its slope for $c$ is $-2 \sum (x_i - c)$. At the lowest point the slope is 0:

$$\sum (x_i - c) = 0 \quad\Rightarrow\quad c = \frac{x_1 + \dots + x_n}{n}$$

With several columns the squared distance is a sum over the columns, so the same holds for each.

There are only finitely many ways to divide the rows, and the cost never rises, so the loop must end. It ends where neither step helps, which is a *local* best. Start 2 went down through nine rounds, from 96.3 to 82.4, and stopped there. To reach 36.7 a centre would have to cross a gap, and every small move towards it costs more.

The proof needs squared distance and the average together. With another distance, for example the sum of absolute differences, the average is no longer the best centre. The median is.

### Exercise: compare with nothing

You saw that noise can score 0.412. So ask a better question: is the inertia of my data *lower than for data without groups* in the same range? Draw random points in a box with the same width and height, run the same procedure, and divide.

<py-cell id="d1-box" title="Harder 1 · my data against a box of noise" uses="four_kinds">
<script type="text/x-python" data-part="starter">
def box(rows, seed):
    """As many rows, spread evenly between the lowest and the highest value of each column."""
    roll = dice(seed)
    low, high = [min(c) for c in zip(*rows)], [max(c) for c in zip(*rows)]
    return [tuple(____ for a, b in zip(low, high)) for _ in rows]      # roll() is between 0 and 1

def share_of_box(rows, k, boxes=5):
    usual = sum(best_of(box(rows, seed), k, starts=3)[2] for seed in range(1, boxes + 1)) / boxes
    return ____                                      # my inertia, as a share of the usual one

for name, rows in (("accounts", standardise(ACCOUNTS)), ("noise", noise(1))):
    print(name, [f"k {k}: {share_of_box(rows, k):.2f}" for k in (2, 3, 4, 5)])
</script>
<script type="text/x-python" data-part="solution">
def box(rows, seed):
    """As many rows, spread evenly between the lowest and the highest value of each column."""
    roll = dice(seed)
    low, high = [min(c) for c in zip(*rows)], [max(c) for c in zip(*rows)]
    return [tuple(a + roll() * (b - a) for a, b in zip(low, high)) for _ in rows]      # roll() is between 0 and 1

def share_of_box(rows, k, boxes=5):
    usual = sum(best_of(box(rows, seed), k, starts=3)[2] for seed in range(1, boxes + 1)) / boxes
    return best_of(rows, k)[2] / usual               # my inertia, as a share of the usual one

for name, rows in (("accounts", standardise(ACCOUNTS)), ("noise", noise(1))):
    print(name, [f"k {k}: {share_of_box(rows, k):.2f}" for k in (2, 3, 4, 5)])
</script>
<script type="text/x-python" data-part="check">
_b = box([(10, 0), (20, 1), (12, 0.5)] * 30, 1)
assert len(_b) == 90 and all(10 <= x <= 20 and 0 <= y <= 1 for x, y in _b), f"The points must lie between the lowest and highest value: 10 to 20 and 0 to 1. Your first three: {_b[:3]}. Use a + roll() * (b - a)."
assert len({x for x, _ in _b}) > 50, "Your points are not spread out. Call roll() for every number."
_s = share_of_box(standardise(ACCOUNTS), 4)
assert _s < 1, f"The accounts have groups, so their inertia should be a small part of the usual one. Yours: {_s:.2f}. Divide mine by usual, not the other way round."
assert abs(_s - 0.46) < 0.01, f"For the accounts with k = 4 the share should be 0.46. Yours: {_s:.2f}. The inertia is the third part of best_of(rows, k)."
</script>
<div data-hint>From a to b: <code>a + roll() * (b - a)</code>.</div>
<div data-hint><code>best_of(rows, k)</code> returns centres, labels and inertia. You need <code>best_of(rows, k)[2] / usual</code>.</div>
</py-cell>

| k | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| accounts | 0.90 | 0.73 | **0.46** | 0.46 |
| noise | 1.03 | 1.05 | 1.05 | 1.03 |

Noise costs as much as noise. The accounts drop to less than half at k = 4, and a fifth cluster gains nothing more against the box. You can do the same with the silhouette: in 20 boxes with k = 4 it lay between 0.383 and 0.449, and our accounts have 0.653.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A line for the silhouette. Boxes of noise lie between 0.38 and 0.45, the accounts at 0.65.">
  <path class="ink" d="M24 84 L416 84"/>
  <text x="18" y="112" font-size="17" class="soft">0</text>
  <text x="404" y="112" font-size="17" class="soft">1</text>
  <path class="ink no" d="M173 74 L173 94 M199 74 L199 94 M173 84 L199 84"/>
  <text x="90" y="58" font-size="18">20 boxes of noise</text>
  <path class="ink hl" d="M280 70 L280 98"/>
  <text x="252" y="58" font-size="18">our accounts</text>
  <text x="90" y="138" font-size="18">a score needs a neighbour</text>
</svg>
</figure>

A refined form of this comparison is known as the **gap statistic**, from a 2001 paper by Tibshirani, Walther and Hastie. We looked up only its title and authors. The code here is our own simple version. It also works for the question that the silhouette cannot answer: is one cluster enough? The silhouette is not defined for k = 1, because there is no "next" cluster.

One caution: a box is only one idea of "no groups". A long diagonal cloud has no groups either, and it fills its box badly, so it will look better than the box.

### Exercise: a better first guess

A run gets stuck when two starting centres fall into one group. The method [[k-means++|k-means-plus-plus]] makes this rare. It picks the first centre at random. Each next one is also picked at random, but rows that are far from all present centres get a higher chance: in proportion to their *squared distance* to the nearest centre.

<py-cell id="d2-plus" title="Harder 2 · spread the starting centres" uses="four_kinds">
<script type="text/x-python" data-part="starter">
def spread_start(rows, k, seed):
    roll = dice(seed)
    centres = [rows[int(roll() * len(rows))]]
    while len(centres) < k:
        far = [____ for row in rows]                 # squared distance to the NEAREST centre so far
        mark = roll() * sum(far)                     # a random point on a line of all these lengths
        for row, d in zip(rows, far):
            mark -= d
            if mark <= 0:
                break
        centres.append(row)                          # the row on whose piece the point fell
    return centres

scaled = standardise(ACCOUNTS)
random_ends = [kmeans(scaled, 4, seed)[2] for seed in range(1, 51)]
spread_ends = [kmeans(scaled, 4, start=spread_start(scaled, 4, seed))[2] for seed in range(1, 51)]
for name, ends in (("random rows", random_ends), ("spread out", spread_ends)):
    print(f"{name}: best result in {sum(e < 37 for e in ends)} of 50 starts")
</script>
<script type="text/x-python" data-part="solution">
def spread_start(rows, k, seed):
    roll = dice(seed)
    centres = [rows[int(roll() * len(rows))]]
    while len(centres) < k:
        far = [min(distance2(row, c) for c in centres) for row in rows]      # squared distance to the NEAREST centre so far
        mark = roll() * sum(far)                     # a random point on a line of all these lengths
        for row, d in zip(rows, far):
            mark -= d
            if mark <= 0:
                break
        centres.append(row)                          # the row on whose piece the point fell
    return centres

scaled = standardise(ACCOUNTS)
random_ends = [kmeans(scaled, 4, seed)[2] for seed in range(1, 51)]
spread_ends = [kmeans(scaled, 4, start=spread_start(scaled, 4, seed))[2] for seed in range(1, 51)]
for name, ends in (("random rows", random_ends), ("spread out", spread_ends)):
    print(f"{name}: best result in {sum(e < 37 for e in ends)} of 50 starts")
</script>
<script type="text/x-python" data-part="check">
_rows = [(0.0,)] * 50 + [(100.0,)] * 2
_hit = sum(sorted(spread_start(_rows, 2, s)) == [(0.0,), (100.0,)] for s in range(1, 21))
assert _hit == 20, f"With 50 rows at 0 and 2 rows at 100, the two centres should always be one of each: a row at distance 0 has no chance. Yours did that in {_hit} of 20 starts. Use distance2(row, c)."
_three = [(0.0,)] * 20 + [(100.0,)] * 20 + [(200.0,)] * 20
_hit = sum(sorted(spread_start(_three, 3, s)) == [(0.0,), (100.0,), (200.0,)] for s in range(1, 21))
assert _hit == 20, f"Three far groups should get one centre each. Yours did that in {_hit} of 20 starts. Take the distance to the nearest centre, with min."
assert sum(e < 37 for e in spread_ends) == 45, f"45 of 50 spread starts should find the best result. Yours: {sum(e < 37 for e in spread_ends)}. The distance must be squared: distance2."
</script>
<div data-hint><code>distance2(row, c)</code> is the squared distance. You need it for every centre so far, and then the smallest.</div>
<div data-hint><code>min(distance2(row, c) for c in centres)</code></div>
</py-cell>

From 35 to **45 of 50**. Not 50: chance remains, so more than one start is still a good idea. The authors prove that the expected cost is at most 8 × (ln k + 2) times the best possible one, before the k-means loop even begins. Plain random starts have no such limit: the result can be worse by any factor.

### Shapes that k-means cannot see

Nearest centre means that the border between two clusters is a straight line halfway between them. Three kinds of groups break that:

- **Long or curved groups.** scikit-learn's guide says that inertia "responds poorly to elongated clusters, or manifolds with irregular shapes". A long group is cut into pieces.
- **Groups of very different width.** The border lies in the middle even if one group is wide and the other narrow, so rows at the edge of the wide group go to the narrow one.
- **Outliers.** One row far away pulls its centre with the square of its distance. With enough clusters it gets one of its own.

| Method | What you choose | Good when |
|---|---|---|
| k-means | the number of clusters | groups are round and similar in width, or you only need handy pieces |
| DBSCAN, HDBSCAN | how dense a group must be | shapes are odd, and some rows should belong to *no* group |
| Hierarchical | where to cut a tree of merges | you want groups inside groups, on a smaller table |
| Gaussian mixture | the number of clusters | groups are ovals, and a row may belong partly to two |

We ran only k-means here.

### With embeddings

For texts, a row is a vector with hundreds of columns that already share one scale. Standardising each column is not needed there, and it changes what the embedding's distances mean. If the vectors have length 1, squared distance and [cosine similarity](#/l/1-neural-networks/vectors-and-dot-products) say the same thing: squared distance = 2 − 2 × similarity. The groups follow what the embedding model finds similar: often topic, and sometimes language or length. Read samples before you name anything.

Do not judge clusters by a flat picture of the vectors. Squeezing hundreds of columns into two moves things around: [dimensionality reduction](#/l/1-neural-networks/dimensionality-reduction) is the lesson for that.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Clusters are slices along one column | Raw units | Print the centres. If they differ in one column only, scale |
| Different clusters after every run | A single random start, or no fixed seed | Run ten starts and compare the inertia |
| "Cluster 3" means something else today | Numbers are arbitrary and change with the start | Match new centres with old ones, or keep names with the centres |
| New rows land in strange clusters | They were scaled with their own average | Store the average and typical distance with the centres |
| One cluster has 2 rows | An outlier took a centre | Look at the rows, then decide |
| An ID or a zip code decides everything | A code was treated as a number | Only use columns where "near" means something |

### In production

- **Keep three things together:** the scaling numbers, the centres and the date. Assigning a new row is then one pass over k centres.
- **Watch the average distance to the own centre.** When it grows, new behaviour has appeared that no cluster describes. The labels will not tell you, since every row always gets one.
- **Test stability before you act.** Cluster two random halves of the data separately. If the centres disagree, do not build a pricing plan on them.
- **Do not test a difference on the columns that made the clusters.** "Cluster A makes more calls than cluster B, and it is significant" is true by construction, even for noise. Test on something that k-means did not see, such as churn.

### Harder exercises

1. Write the stability test: split the accounts at random in two halves, cluster each, and compare the centres. Do the same with `noise(1)`.
2. Add one account with 20,000 calls per day. What happens to the standardised columns, and to the clusters with k = 4?
3. Replace the average by the median of each column in the centre step, and repeat exercise 2.

### Interview questions

**How do you choose k?**
First by purpose: how many groups can we act on? Then by numbers: the elbow of the inertia, the peak of the silhouette, a comparison with data without groups, and stability on two halves. Inertia alone always prefers more clusters.

**Your k-means gives other clusters each time. Why, and what do you do?**
It ends in a local best that depends on the start. Use k-means++, several starts, keep the lowest inertia, fix the seed. If the best results still disagree, the data may have no clear groups.

**A colleague shows five customer segments with a silhouette of 0.41. What do you ask?**
Which columns, in which units? What does the same procedure give on random data of that range? In our test noise reached 0.412. Do the segments return on another half of the data? And do they differ in something that was not used to make them?

**When is it fine that no real groups exist?**
When you need pieces and not truth: search cells, sampling across all kinds of traffic, a reading plan.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why can inertia not choose k, and what can you use?

<div slot="answer">

It falls with every added cluster, down to 0 when each row is its own centre. Look for the elbow, the peak of the silhouette, and compare with data that has no groups.

</div>
</recall-q>
<recall-q id="r2">

K-means found four clean clusters with a silhouette of 0.41. What does that prove?

<div slot="answer">

That the data was divided in four, nothing more. Evenly spread random points gave 0.412. Compare with noise, test stability, and check a column that was not used.

</div>
</recall-q>
<recall-q id="r3">

What do you do before and during k-means so that its answer is worth reading?

<div slot="answer">

Before: choose columns where "near" means something, and bring them to one scale. During: several starts, best k-means++, and keep the lowest inertia for the same k.

</div>
</recall-q>
</recall-set>

Next: [dimensionality reduction](#/l/1-neural-networks/dimensionality-reduction), for when there are too many columns to look at.

## Resources

<res-list ids="elements-of-statistical-learning,sklearn-clustering-guide,arthur-kmeans-plus-plus,clio-paper"></res-list>
