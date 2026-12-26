---
id: 1-neural-networks/dimensionality-reduction
title: Classical ML 7: dimensionality reduction
build: Principal component analysis (PCA) from scratch. You find the one direction that keeps the most, squeeze five columns into two, and catch the broken machine that the two-column map hides.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "vectors"]
widget: dimensionality-reduction
sources:
  - Wattenberg, Viégas and Johnson, How to Use t-SNE Effectively | https://distill.pub/2016/misread-tsne/ | 2016-10-13
  - scikit-learn user guide, Decomposing signals in components | https://scikit-learn.org/stable/modules/decomposition.html | opened 2026-12-26
  - scikit-learn, TSNE | https://scikit-learn.org/stable/modules/generated/sklearn.manifold.TSNE.html | opened 2026-12-26
  - umap-learn, Using UMAP for Clustering | https://umap-learn.readthedocs.io/en/latest/clustering.html | opened 2026-12-26
  - umap-learn, Basic UMAP Parameters | https://umap-learn.readthedocs.io/en/latest/parameters.html | opened 2026-12-26
---

A table with 50 columns is hard to plot, slow to search and expensive to store. Often most of its columns repeat each other: requests, CPU and network all rise when a server is busy. [[Dimensionality reduction|dimensionality-reduction]] replaces many columns with a few new ones that keep most of what differs between the rows. In this lesson you build the oldest method, [[PCA|pca]], from two small functions. Then you see how it can fool you, and what the pretty maps called t-SNE and UMAP can and cannot say.

### What runs on this page

- **All data is made up by us**: five small machines you can check by hand, and a fleet of 60 machines with five numbers each. One of the 60 was broken on purpose.
- **PCA runs in full**, in plain Python, in your browser.
- **t-SNE and UMAP were not run for this page.** What it says about their plots comes from the sources linked beside it. One exercise in Go deeper computes the first step of t-SNE, and no plot.

## Predict

Five machines, two numbers each. You have room for only **one** number per machine.

| Machine | CPU % | Memory GB |
|---|---|---|
| A | 54 | 32 |
| B | 46 | 28 |
| C | 49 | 32 |
| D | 51 | 28 |
| E | 50 | 30 |

Call the "spread" of a column its [[variance]]: the average squared distance from the column's average. CPU has a spread of 6.8 and memory 3.2, together 10. So if you store CPU and drop memory, you keep 68%.

<predict-q id="p-best" kind="choice">

The one number may also be a mix, such as "so much of CPU plus so much of memory". What is the most that one number can keep of these five machines?

- 68%. CPU is the best single number there is
- <span data-correct>80%, with a mix of the two</span>
- 100%, if the mix is chosen well

<div slot="reveal">

**80%.** CPU and memory partly move together: A is high on both, B is low on both. One mix can carry that shared part. C and D do not follow the pattern, and their difference is lost.

100% would need all five points to lie on one line. You are about to see that they do not.

</div>
</predict-q>

## Play

The dots are the five machines, drawn around their average. The line is a direction. Each machine is replaced by its **shadow** on the line: one number, the distance along it.

1. Move the slider. Watch the shadows spread out and bunch up. Where do they spread the most? Then press **Best direction**.
2. Count memory in **tenths of a gigabyte** and press **Best direction** again. The machines did not change. What did?
3. Press **Reset**, then try to reach 100% by editing the machines.

<axis-bench id="bench"></axis-bench>

The player finds the best direction for the machines in the box, without trying angles.

<flow-player flow="spread-to-one-number" input-from="#bench" title="From two columns to one"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A dot, its shadow on a line, and the right angle between them. Distance from the middle squared equals the part kept squared plus the part lost squared.">
  <path class="ink" d="M30 190 L270 70"/>
  <path class="ink" d="M150 40 L188 111"/>
  <circle cx="150" cy="40" r="5" fill="currentColor"/>
  <path class="ink hl" d="M62 174 L188 111"/>
  <path class="ink" d="M62 174 L150 40"/>
  <text x="180" y="64" font-size="17">lost</text>
  <text x="126" y="168" font-size="17">kept</text>
  <text x="34" y="100" font-size="17">all of it</text>
  <text x="14" y="224" font-size="18">all² = kept² + lost²</text>
</svg>
</figure>

<catch-up id="dot-product">

In this lesson: the shadow of machine A on a direction is one dot product. A sits at `[4, 2]` from the average and the best direction is `[0.894, 0.447]`, so its shadow is `4 × 0.894 + 2 × 0.447 = 4.47`.

</catch-up>

PCA asks one question: **along which direction do the shadows spread the most?**

1. **Centre.** Subtract each column's average. What matters is how rows differ, not where they all sit.
2. **Measure the spread** in the [[covariance]] table. On its diagonal is the spread of each column. Off the diagonal is how two columns move together: positive when both are high in the same rows.
3. **Find the direction** of length 1 along which the shadows spread most. It is called the first [[principal component|principal-component]].
4. **Keep the shadow, drop the rest.** Want a second number? Look again in what is left, at a right angle to the first.

The most spread kept is also the least error made. A row, its shadow and the line form a right triangle, so for every row *all² = kept² + lost²*. "All" is fixed by the data. Whatever makes the kept part larger makes the lost part smaller.

<predict-q id="p-cd" kind="number" answer="0" accept="0|zero">

C sits at `[-1, 2]` from the average and D at `[1, -2]`. The best direction points along `[2, 1]`. What is the shadow of C on it?

<div slot="reveal">

**0**, because `-1 × 2 + 2 × 1 = 0`. D gives 0 too, and so does E, which sits on the average. Three different machines have become the same number. That is the 20% you lost.

</div>
</predict-q>

Think of it as lossy compression, like a JPEG: the shared pattern stays and the small deviations go. The comparison stops at the judge. JPEG was designed around what people see. PCA only knows the size of the numbers. It cannot tell a deviation that is noise from one that is your outage.

## Code along

Already loaded: `POINTS`, `FLEET`, `COLUMNS`, and small helpers. `dot(a, b)` is the dot product, `unit(v)` cuts a vector to length 1, and `show(v)` rounds.

### Step 1: centre, then the covariance table

<py-cell id="s1-cov" title="Step 1 · how the columns spread, and move together" uses="main_axis">
<script type="text/x-python" data-part="starter">
def centre(rows):
    middle = [sum(column) / len(rows) for column in zip(*rows)]    # one average per column
    return [[____ for x, m in zip(row, middle)] for row in rows]

def covariance(rows):                       # rows must be centred
    columns = list(zip(*rows))
    # for every pair of columns: multiply row by row, add up, divide by the number of rows
    return [[____ for b in columns] for a in columns]

for row in centre(POINTS):
    print(row)
print(covariance(centre(POINTS)))
</script>
<script type="text/x-python" data-part="solution">
def centre(rows):
    middle = [sum(column) / len(rows) for column in zip(*rows)]    # one average per column
    return [[x - m for x, m in zip(row, middle)] for row in rows]

def covariance(rows):                       # rows must be centred
    columns = list(zip(*rows))
    # for every pair of columns: multiply row by row, add up, divide by the number of rows
    return [[dot(a, b) / len(rows) for b in columns] for a in columns]

for row in centre(POINTS):
    print(row)
print(covariance(centre(POINTS)))
</script>
<script type="text/x-python" data-part="check">
_c = centre(POINTS)
assert _c[0] == [4, 2], f"Machine A has CPU 54 and memory 32, and the averages are 50 and 30, so it sits at [4, 2]. Yours is {_c[0]}. Subtract the average: x - m."
_t = covariance(_c)
assert abs(_t[0][0] - 34) > 1e-6, "You added the products up and did not divide by the number of rows. Spread is an average: dot(a, b) / len(rows)."
assert abs(_t[0][0] - 17) > 1e-6, "You divided by the number of columns, 2. Divide by the number of rows: len(rows) is 5."
assert abs(_t[0][0] - 6.8) < 1e-9, f"CPU's squares are 16 + 16 + 1 + 1 + 0 = 34, and 34 / 5 = 6.8. Your table starts with {_t[0][0]}."
assert abs(_t[0][1] - 2.4) < 1e-9 and abs(_t[1][1] - 3.2) < 1e-9, f"The table should be [[6.8, 2.4], [2.4, 3.2]]. Yours is {_t}. Multiply column a with column b: dot(a, b)."
</script>
<div data-hint>Centring is a subtraction: the value minus its column's average, <code>x - m</code>.</div>
<div data-hint>One cell of the table is <code>dot(a, b) / len(rows)</code>. When <code>a</code> and <code>b</code> are the same column, that is the column's variance.</div>
</py-cell>

The 2.4 is positive: machines with more CPU tend to have more memory in use. If it were 0, no mix could beat the better column.

### Step 2: find the best direction by repeating one line

Multiplying a vector by the covariance table turns it towards the direction of most spread. So guess, multiply, cut back to length 1, and repeat. This is [[power iteration|power-iteration]].

<py-cell id="s2-power" title="Step 2 · power iteration" uses="main_axis" needs="s1-cov">
<script type="text/x-python" data-part="starter">
def top_direction(table, steps=50):
    v = unit([1.0 + 0.1 * i for i in range(len(table))])     # any start will do
    for _ in range(steps):
        product = [dot(row, v) for row in table]             # the table times v
        v = ____                                             # back to length 1
    spread = dot(v, [dot(row, v) for row in table])          # the variance of the shadows
    return v, spread

table = covariance(centre(POINTS))
for steps in (0, 1, 2, 5, 50):
    v, spread = top_direction(table, steps)
    print(steps, show(v, 3), "spread", round(spread, 3))
</script>
<script type="text/x-python" data-part="solution">
def top_direction(table, steps=50):
    v = unit([1.0 + 0.1 * i for i in range(len(table))])     # any start will do
    for _ in range(steps):
        product = [dot(row, v) for row in table]             # the table times v
        v = unit(product)                                    # back to length 1
    spread = dot(v, [dot(row, v) for row in table])          # the variance of the shadows
    return v, spread

table = covariance(centre(POINTS))
for steps in (0, 1, 2, 5, 50):
    v, spread = top_direction(table, steps)
    print(steps, show(v, 3), "spread", round(spread, 3))
</script>
<script type="text/x-python" data-part="check">
_v, _s = top_direction([[6.8, 2.4], [2.4, 3.2]])
assert abs(dot(_v, _v) - 1) < 1e-6, f"The direction must have length 1, and yours has length {dot(_v, _v) ** 0.5:.4g}. Without the cut, the numbers grow 8 times per round. Use unit(product)."
assert abs(_v[0] - 0.7399) > 1e-3 and abs(_v[0] - 0.6727) > 1e-3, "The direction never moved from the starting guess. Cut the product, not v: unit(product)."
assert abs(_v[0] - 0.8944) < 1e-3 and abs(_v[1] - 0.4472) < 1e-3, f"It should settle at [0.894, 0.447], which points along [2, 1]. Yours is {show(_v, 3)}."
assert abs(_s - 8) < 1e-6, f"The spread along it should be 8. Yours is {_s}."
</script>
<div data-hint>The helper <code>unit</code> divides a vector by its own length. What do you have to give it?</div>
<div data-hint><code>v = unit(product)</code></div>
</py-cell>

The spread is 8 out of 10. That is the 80%, and no angle was tried. After five rounds the direction is within 0.001 of its final place.

### Step 3: squeeze five columns into two

Now the fleet: 60 machines, five columns in five different units. First [[standardise]] every column: (value − average) ÷ √spread. Each then has spread 1, and a change of unit cancels out. Then take the best direction, take its spread out of the table, and look again. `take_out` does the second part and is supplied.

<py-cell id="s3-components" title="Step 3 · several directions, best first" uses="main_axis" needs="s2-power">
<script type="text/x-python" data-part="starter">
def components(table, k):
    found = []
    for _ in range(k):
        v, spread = top_direction(table, 200)
        found.append((v, spread))
        table = take_out(table, v, spread)       # what is left when v is gone
    return found

def shares(table, k):
    total = ____                                 # the spread of all columns: the diagonal, added up
    return [spread / total for _, spread in components(table, k)]

rows = standardise(FLEET)
table = covariance(rows)
print("shares:", [f"{s:.1%}" for s in shares(table, 5)])
for v, _ in components(table, 2):
    print(dict(zip(COLUMNS, show(v))))
</script>
<script type="text/x-python" data-part="solution">
def components(table, k):
    found = []
    for _ in range(k):
        v, spread = top_direction(table, 200)
        found.append((v, spread))
        table = take_out(table, v, spread)       # what is left when v is gone
    return found

def shares(table, k):
    total = sum(table[i][i] for i in range(len(table)))     # the diagonal, added up
    return [spread / total for _, spread in components(table, k)]

rows = standardise(FLEET)
table = covariance(rows)
print("shares:", [f"{s:.1%}" for s in shares(table, 5)])
for v, _ in components(table, 2):
    print(dict(zip(COLUMNS, show(v))))
</script>
<script type="text/x-python" data-part="check">
_s = shares([[6.8, 2.4], [2.4, 3.2]], 2)
assert abs(_s[0] - 8 / 14.8) > 1e-6, "You added up the whole table. The numbers off the diagonal are not spread, they say how two columns move together. Add table[i][i] only."
assert abs(_s[0] - 0.8) < 1e-6 and abs(_s[1] - 0.2) < 1e-6, f"For the five machines the shares are 0.8 and 0.2, because 8 and 2 are out of 6.8 + 3.2 = 10. Yours are {_s}."
_f = shares(covariance(standardise(FLEET)), 5)
assert abs(_f[0] - 0.613) < 1e-3 and abs(sum(_f) - 1) < 1e-6, f"The fleet's five shares should start at 61.3% and add up to 1. Yours: {_f}."
assert abs(shares([[2, 0, 0], [0, 1, 0], [0, 0, 1]], 1)[0] - 0.5) < 1e-6, "The total must come from the table that was passed in. A fixed number such as 5 fits standardised columns of the fleet only."
</script>
<div data-hint>For the five machines the total was 6.8 + 3.2. Where are those two numbers in the table?</div>
<div data-hint><code>sum(table[i][i] for i in range(len(table)))</code></div>
</py-cell>

Two directions keep 61.3% + 36.2% = 97.5% of the spread. Five columns became two. The first leans on requests, CPU and network, about 0.54 each. The second leans on memory and open files, 0.66 each. We planted two hidden causes, load and a leak, and PCA was never told.

<figure class="hand-note">
<svg viewBox="0 0 340 120" role="img" aria-label="Five columns become two numbers and a remainder. The remainder is what gets thrown away.">
  <text x="12" y="52" font-size="19">5 columns</text>
  <path class="ink" d="M104 40 L150 28 M142 24 L152 28 L144 35"/>
  <path class="ink" d="M104 54 L150 78 M140 78 L152 79 L146 69"/>
  <text x="162" y="34" font-size="19">2 numbers, 97.5%</text>
  <text x="162" y="86" font-size="19">the rest, 2.5%</text>
  <path class="ink hl" d="M160 94 Q220 100 278 93"/>
  <text x="162" y="114" font-size="15" class="soft">look here when it breaks</text>
</svg>
</figure>

Look closer, though. Memory has 0.25 in the first direction. A component is a mix that spreads a lot. It is not a cause, and any name you give it is yours.

### Step 4: how many to keep, and what is lost

The lost part of a row is the squared distance between the row and what you can rebuild from its shadows. This is the [[reconstruction error|reconstruction-error]].

<py-cell id="s4-lost" title="Step 4 · choose k, measure the loss" uses="main_axis" needs="s3-components">
<script type="text/x-python" data-part="starter">
def how_many(parts, goal):
    """The smallest number of directions whose shares add up to the goal."""
    kept = 0
    for k, part in enumerate(parts, start=1):
        kept += part
        if ____:
            return k
    return len(parts)

def lost(row, directions):
    scores = [dot(row, v) for v in directions]        # the few numbers you store
    back = [sum(s * v[i] for s, v in zip(scores, directions)) for i in range(len(row))]
    return ____                                       # squared differences, added up

parts = shares(covariance(standardise(FLEET)), 5)
for goal in (0.5, 0.9, 0.99):
    print(f"{goal:.0%} needs", how_many(parts, goal))

best = [top_direction(covariance(centre(POINTS)))[0]]
print("lost, A to E:", show([lost(row, best) for row in centre(POINTS)]))
</script>
<script type="text/x-python" data-part="solution">
def how_many(parts, goal):
    """The smallest number of directions whose shares add up to the goal."""
    kept = 0
    for k, part in enumerate(parts, start=1):
        kept += part
        if kept >= goal:
            return k
    return len(parts)

def lost(row, directions):
    scores = [dot(row, v) for v in directions]        # the few numbers you store
    back = [sum(s * v[i] for s, v in zip(scores, directions)) for i in range(len(row))]
    return sum((x - b) ** 2 for x, b in zip(row, back))

parts = shares(covariance(standardise(FLEET)), 5)
for goal in (0.5, 0.9, 0.99):
    print(f"{goal:.0%} needs", how_many(parts, goal))

best = [top_direction(covariance(centre(POINTS)))[0]]
print("lost, A to E:", show([lost(row, best) for row in centre(POINTS)]))
</script>
<script type="text/x-python" data-part="check">
assert how_many([0.6, 0.3, 0.1], 0.85) == 2, f"0.6 + 0.3 = 0.9 reaches 0.85, so 2 directions are enough. Yours says {how_many([0.6, 0.3, 0.1], 0.85)}. Compare the running total `kept` with the goal, not the single share `part`."
assert how_many([0.5, 0.5], 0.5) == 1, "Reaching the goal exactly is enough: kept >= goal."
_b = [[0.8944271909999159, 0.4472135954999579]]
_l = [lost(r, _b) for r in ([4, 2], [-1, 2], [0, 0])]
assert abs(_l[1]) > 1e-6, "Machine C is at [-1, 2] and its shadow is 0, so all of it is lost: 5. Yours says 0. Positive and negative differences cancel when you add them. Square them first."
assert abs(_l[1] - 5) < 1e-6, f"Machine C is at [-1, 2] and is rebuilt as [0, 0]. The squared differences are 1 + 4 = 5. Yours is {_l[1]}. Compare `row` with `back`."
assert abs(_l[0]) < 1e-6, f"Machine A lies on the line, so nothing of it is lost. Yours is {_l[0]}."
</script>
<div data-hint><code>kept</code> already holds the shares so far. Stop as soon as it has reached <code>goal</code>.</div>
<div data-hint>The loss is <code>sum((x - b) ** 2 for x, b in zip(row, back))</code>.</div>
</py-cell>

C and D lose 5 each, 10 in total. Divided by five machines that is 2: exactly the spread of the direction you dropped.

## Break it

<break-it id="b1">

**Experiment 1: skip the standardising.** The same fleet, only centred. Requests are in the hundreds, CPU in the tens.

<predict-q id="b1-p" kind="choice">

In raw units, how much of the spread do the first two directions keep? Standardised, it was 97.5%.

- Much less, because the columns no longer match
- <span data-correct>Even more, over 99.9%</span>
- The same. Units do not matter to a direction

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · raw units" uses="main_axis">
<script type="text/x-python" data-part="starter">
def report(name, rows):
    table = covariance(centre(rows))
    total = sum(table[i][i] for i in range(5))
    found = components(table, 2)
    print(f"{name}: two directions keep {sum(s for _, s in found) / total:.2%}")
    for v, _ in found:
        print("   ", dict(zip(COLUMNS, show(v))))

report("raw", FLEET)
report("requests per minute", [[row[0] * 60, *row[1:]] for row in FLEET])
report("standardised", standardise(FLEET))
</script>
</py-cell>

<div slot="why">

**99.96%, and the map is worse.** The spread of a column is in its own units, squared. Requests have a spread of 23,850, open files 17,728, and CPU 102. So the "best" directions are requests and open files, nearly alone: 0.93 and 0.93. CPU gets 0.06 and 0.01 (without its sign). You have not combined five columns. You have picked the two with the largest numbers.

Count requests per minute instead of per second, and the first direction is requests and nothing else. Nothing happened to the machines. Somebody changed a unit.

So a high share is no proof of a good map. Standardise when the columns have different units. When they share one unit, such as the positions of an embedding, their sizes may mean something, and centring alone is usual.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the machine that broke.** In machine 17 the CPU is 12 points higher than its load explains: a runaway process, say. We planted it. Standardised, two directions kept 97.5%, so you draw all 60 machines on a map of those two numbers and look for the odd one.

<predict-q id="b2-p" kind="choice">

Where is machine 17 on that map?

- Far out. It is the strangest machine, so it is at the edge
- <span data-correct>Among the others. 15 machines are further from the middle</span>
- Exactly in the middle

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · look at the map, then in the bin" uses="main_axis">
<script type="text/x-python" data-part="starter">
rows = standardise(FLEET)
two = [v for v, _ in components(covariance(rows), 2)]

on_the_map = []
thrown_away = []
for number, row in enumerate(rows):
    scores = shadows(row, two)
    back = rebuild(scores, two)
    on_the_map.append((dot(scores, scores) ** 0.5, number))
    thrown_away.append((sum((x - b) ** 2 for x, b in zip(row, back)), number))

place = [number for _, number in sorted(on_the_map, reverse=True)].index(17) + 1
print("machine 17 on the map: place", place, "of 60 by distance from the middle")
print("most thrown away:")
for size, number in sorted(thrown_away, reverse=True)[:3]:
    print("   machine", number, "lost", round(size, 2))
print("average lost:", round(sum(size for size, _ in thrown_away) / 60, 2))
</script>
</py-cell>

<div slot="why">

**The map hides it. The bin holds it.** On the map machine 17 is in place 16 of 60. In the part that was thrown away it is first by far: 1.33, with the next at 0.33 and an average of 0.12.

The map keeps what most machines share, and a fault breaks what they share. Requests, CPU and network rise together. Machine 17 breaks that rule, and breaking it is a rare, small deviation in total, so PCA drops it.

Two lessons. "97.5% kept" is an average over all rows and says nothing about the row you care about. And the reconstruction error is itself a useful alarm: rows that rebuild badly do not follow the usual pattern. [Anomaly detection](#/l/1-neural-networks/anomaly-detection) goes on from there.

</div>
</break-it>

## In real models

**Where PCA is used**

- **Smaller vectors.** One million [embeddings](#/l/0-start/embeddings-map) of 1,536 numbers at 4 bytes each take 6.1 GB. With 256 numbers each they take 1.0 GB. That is our arithmetic. Whether search still finds the right documents is a separate question: measure [recall](#/l/9-rag/retrieval-metrics) on your own queries before and after. [Product quantization](#/l/9-rag/product-quantization) is another way to pay less.
- **A step before something slower.** scikit-learn says of t-SNE that it is "highly recommended" to first reduce very wide data with another method, "e.g. PCA for dense data", to "a reasonable amount (e.g. 50)".
- **A first look.** Plot the first two directions of any new table. It takes seconds, and the same data gives the same picture every time, apart from a possible mirror flip.

scikit-learn's PCA "centers but does not scale the input data for each feature". So Experiment 1 is waiting for you in the library too. Standardise yourself.

**Maps that bend: t-SNE and UMAP**

PCA can only cast shadows on straight lines. [[t-SNE|t-sne]] and [[UMAP|umap]] draw a map in which near neighbours stay near, and bend everything else to make that possible. They draw striking islands. We did not run either one here. This is what the sources say you may read from such a plot.

| You see | May you believe it? |
|---|---|
| Two points close together | Mostly. Keeping neighbours together is what these methods work at |
| One island larger than another | **No.** "you cannot see relative sizes of clusters in a t-SNE plot" |
| Two islands far apart | **Perhaps not.** Distances between well-separated clusters "may mean nothing" |
| Several clear clumps | **Check.** Random points showed "dramatic clusters" at a low [[perplexity]] setting |
| One group torn in two | **Check.** UMAP "can also create false tears in clusters" |
| The axes | **No.** A place on the map has no unit. In PCA, each axis is a known mix of columns |

The quotes on t-SNE are from [Wattenberg, Viégas and Johnson](https://distill.pub/2016/misread-tsne/), whose page lets you play with real plots. The one on tears is from [UMAP's own documentation](https://umap-learn.readthedocs.io/en/latest/clustering.html), which adds that UMAP, "like t-SNE, does not completely preserve density".

<figure class="hand-note">
<svg viewBox="0 0 340 130" role="img" aria-label="Two islands in a t-SNE plot. The size of an island and the gap between islands are crossed out. Who is next to whom is underlined.">
  <circle class="ink" cx="50" cy="50" r="32"/>
  <circle class="ink" cx="150" cy="50" r="14"/>
  <text x="190" y="36" font-size="18">size</text>
  <path class="ink no" d="M186 32 L228 28"/>
  <text x="190" y="66" font-size="18">gap</text>
  <path class="ink no" d="M186 62 L224 58"/>
  <text x="14" y="114" font-size="18">who is next to whom</text>
  <path class="ink hl" d="M12 122 Q90 128 176 121"/>
</svg>
</figure>

**What to do with this as an engineer**

1. Standardise columns with different units. Then read which columns each direction leans on.
2. Never report the share alone. Look at the rows that rebuild worst.
3. Treat a t-SNE or UMAP plot as a source of questions. Confirm every group in the original columns.
4. Draw several plots with different settings and seeds. Trust what stays.
5. Do not set an alert, a threshold or a budget on a distance in such a map.

## Go deeper

### Why repeating the multiplication works

Take the five machines. There are two special directions, `[2, 1]` and `[-1, 2]`, cut to length 1. For each of them, multiplying by the table only stretches the vector and does not turn it:

- `[6.8×2 + 2.4×1, 2.4×2 + 3.2×1] = [16, 8]`, which is **8** times `[2, 1]`
- `[6.8×-1 + 2.4×2, 2.4×-1 + 3.2×2] = [-2, 4]`, which is **2** times `[-1, 2]`

Such a direction is called an **eigenvector** of the table and its stretch factor the **eigenvalue**. For a covariance table the eigenvalue is the spread along that direction, which is why 8 + 2 = 10.

Any starting guess is a mix of the two. Each round multiplies one part by 8 and the other by 2, so relative to the first, the second shrinks to a quarter. After 5 rounds it has shrunk by 4⁵ = 1,024. That is why Step 2 settled so fast.

It also tells you when it will not. If the two largest spreads are nearly equal, the factor per round is close to 1 and the direction keeps drifting. That is not a numerical accident. When the data spreads equally in two directions, there is no single best one, and a few new rows can swing the answer around. Then the *plane* of the two is stable and the axes inside it are not.

The starting guess can fail in one case: when it is exactly at a right angle to the answer. Libraries start from random numbers for that reason.

### Without the table

The covariance table has one cell for every pair of columns. With 1,536 columns that is 2.4 million cells, and building it from *n* rows takes about *n* × 1,536² multiplications. You can skip it. The table is the rows multiplied with themselves, so "table times v" can be done in two passes over the rows: first one score per row, then one sum per column. Each round costs about 2 × *n* × 1,536. The table pays for itself only after about 1,536 ÷ 2 = 768 rounds.

<py-cell id="d1-rows" title="Exercise · the best direction from the rows alone" uses="main_axis">
<script type="text/x-python" data-part="starter">
def direction_from_rows(rows, steps=50):
    """rows are centred. No covariance table is built."""
    v = unit([1.0 + 0.1 * i for i in range(len(rows[0]))])
    for _ in range(steps):
        scores = [____ for row in rows]                       # first pass: one number per row
        product = [____ for column in zip(*rows)]             # second pass: one number per column
        v = unit(product)
    return v

print(show(direction_from_rows(centre(POINTS)), 3))
print(show(direction_from_rows(standardise(FLEET))))
</script>
<script type="text/x-python" data-part="solution">
def direction_from_rows(rows, steps=50):
    """rows are centred. No covariance table is built."""
    v = unit([1.0 + 0.1 * i for i in range(len(rows[0]))])
    for _ in range(steps):
        scores = [dot(row, v) for row in rows]                # first pass: one number per row
        product = [dot(column, scores) for column in zip(*rows)]    # second pass: one number per column
        v = unit(product)
    return v

print(show(direction_from_rows(centre(POINTS)), 3))
print(show(direction_from_rows(standardise(FLEET))))
</script>
<script type="text/x-python" data-part="check">
_v = direction_from_rows(centre(POINTS))
assert len(_v) == 2, f"The direction needs one number per column, 2 here. Yours has {len(_v)}. The second pass goes over the columns."
assert abs(_v[0] - 0.8944) < 1e-3, f"For the five machines it should reach [0.894, 0.447] again. Yours is {show(_v, 3)}. The second pass is the dot product of a column with the scores, not a plain sum."
_w = direction_from_rows(standardise(FLEET))
assert show(_w) == [0.53, 0.55, 0.54, 0.25, 0.25], f"For the fleet it should match Step 3: [0.53, 0.55, 0.54, 0.25, 0.25]. Yours is {show(_w)}."
</script>
<div data-hint>First pass: the shadow of a row on <code>v</code>. You have written that line before.</div>
<div data-hint>Second pass: <code>dot(column, scores)</code>. A column and the scores both have one number per row.</div>
</py-cell>

We left out the division by *n*, because `unit` removes it. Libraries do the same job with a method called the **singular value decomposition (SVD)**, which works on the rows directly. A truncated SVD stops after the first few directions. The next lesson, [recommendation systems](#/l/1-neural-networks/recommendation-systems), squeezes a table in the same way when most of its cells are empty, and there this method no longer applies.

### Why island sizes vanish in t-SNE

t-SNE starts by turning distances into shares. For each point it puts a bell curve on that point: near points get a large share of its attention, far ones almost none. The shares add up to 1. The width of the bell is chosen **separately for each point**, so that everyone has about the same number of effective neighbours. That number is the perplexity: an even split over 5 neighbours has a perplexity of 5. scikit-learn's default is 30.

You can run this first step. Below are 20 points in a tight group and the same shape again, 10 times as wide. The second step, moving points on a sheet until their shares match, is not run here.

<py-cell id="d2-width" title="Exercise · one bell per point" uses="main_axis">
<script type="text/x-python" data-part="starter">
import math

def neighbour_shares(squares, me, width):
    raw = [0 if j == me else math.exp(-d / (2 * width * width)) for j, d in enumerate(squares)]
    return [r / sum(raw) for r in raw] if sum(raw) else raw

def perplexity(parts):
    return math.exp(-sum(p * math.log(p) for p in parts if p > 0))

def find_width(squares, me, target):
    low, high = 0.001, 1000.0
    for _ in range(50):                                      # halve the range, as in a binary search
        middle = math.sqrt(low * high)
        if perplexity(neighbour_shares(squares, me, middle)) < target:
            ____                                             # too few neighbours. Which end moves?
        else:
            ____
    return middle

def two_groups(gap):
    roll = dice(5)
    shape = [[bell(roll), bell(roll)] for _ in range(20)]
    return shape + [[gap + 10 * x, 10 * y] for x, y in shape]

for gap in (100, 1000):
    points = two_groups(gap)
    table = [[(a - c) ** 2 + (b - d) ** 2 for c, d in points] for a, b in points]
    widths = [find_width(table[i], i, 5) for i in range(40)]
    across = sum(neighbour_shares(table[20], 20, widths[20])[:20])
    print(f"gap {gap}: average width {sum(widths[:20]) / 20:.2f} (tight), {sum(widths[20:]) / 20:.2f} (wide)",
          f" share across the gap: {across:.0e}")
</script>
<script type="text/x-python" data-part="solution">
import math

def neighbour_shares(squares, me, width):
    raw = [0 if j == me else math.exp(-d / (2 * width * width)) for j, d in enumerate(squares)]
    return [r / sum(raw) for r in raw] if sum(raw) else raw

def perplexity(parts):
    return math.exp(-sum(p * math.log(p) for p in parts if p > 0))

def find_width(squares, me, target):
    low, high = 0.001, 1000.0
    for _ in range(50):                                      # halve the range, as in a binary search
        middle = math.sqrt(low * high)
        if perplexity(neighbour_shares(squares, me, middle)) < target:
            low = middle                                     # too few neighbours: wider
        else:
            high = middle
    return middle

def two_groups(gap):
    roll = dice(5)
    shape = [[bell(roll), bell(roll)] for _ in range(20)]
    return shape + [[gap + 10 * x, 10 * y] for x, y in shape]

for gap in (100, 1000):
    points = two_groups(gap)
    table = [[(a - c) ** 2 + (b - d) ** 2 for c, d in points] for a, b in points]
    widths = [find_width(table[i], i, 5) for i in range(40)]
    across = sum(neighbour_shares(table[20], 20, widths[20])[:20])
    print(f"gap {gap}: average width {sum(widths[:20]) / 20:.2f} (tight), {sum(widths[20:]) / 20:.2f} (wide)",
          f" share across the gap: {across:.0e}")
</script>
<script type="text/x-python" data-part="check">
_sq = [0, 1, 1, 4, 9, 16, 25]
_w = find_width(_sq, 0, 3)
assert _w < 900, "The width ran to the top of the range. A wider bell gives MORE neighbours. When there are too few, the answer is above the middle, so raise the low end: low = middle."
assert _w > 0.0011, "The width ran to the bottom of the range. When there are too few neighbours, the bell must get wider: low = middle, else high = middle."
_p = perplexity(neighbour_shares(_sq, 0, _w))
assert abs(_p - 3) < 0.01, f"At the width you return, the perplexity should be 3. It is {_p:.3f}."
</script>
<div data-hint>A wider bell reaches more neighbours, so the perplexity goes up with the width.</div>
<div data-hint>Too few neighbours: <code>low = middle</code>. Otherwise: <code>high = middle</code>.</div>
</py-cell>

The average bell is 0.48 wide in the tight group and 4.77 in the wide one: 10 times as wide, for a group that is 10 times as wide. The shares inside the two groups come out the same. So from this step on, **the size of a group is no longer in the data**, and no plot can show it.

The distance between the groups goes the same way. At a gap of 100, a point gives the other group a share of about 1e-30. At 1,000 the computer rounds it to 0. Both mean "not a neighbour". Ten times as far leaves no trace. With a larger perplexity some of it can come back, which is why Wattenberg and his co-authors tell you to look at several values.

### Fit on the past, apply to the new

The averages, the spreads and the directions are all learned from data. They are a model, and the rules of [splits](#/l/1-neural-networks/overfitting-and-splits) apply: fit them on training rows only, save them, and apply the saved numbers to everything after. Standardising the test rows with their own average is a leak.

This is also a difference in kind between the methods. PCA gives you a function: a new row costs one dot product per direction. scikit-learn's `TSNE` offers `fit_transform` and no `transform` method, so a new point has no place on an old map. That makes it a tool for a picture and not for a pipeline.

### What PCA cannot see

- **Bends.** Points on a circle spread equally in all directions. PCA keeps half with one number, though one angle describes them completely.
- **Labels.** PCA never sees what you want to predict. The direction that separates paying customers may be the one it drops, as with machine 17. If you have labels, try the model on all columns first.
- **Outliers.** Spread is squared, so one wild row can pull the first direction towards itself.
- **Meaning.** Every component mixes all columns. If someone will ask "why was this request flagged?", keeping five real columns may beat two mixed ones.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| The first direction is one column | Different units, no standardising | Print the diagonal of the covariance table |
| The first direction points at the average row | The rows were not centred | Every centred column must add up to 0 |
| Results flip sign between runs or versions | A direction and its opposite are equally good | Fix a rule, such as "the largest weight is positive" |
| Good offline, bad live | The live service computes its own averages | Save averages, spreads and directions as one file with a version |
| Old and new vectors do not match in search | PCA was fitted again on new data, and old vectors were kept | One fit per index. Refit means re-encode everything |
| [Clusters](#/l/1-neural-networks/clustering) in the plot that nobody can explain | Groups were read off a t-SNE or UMAP map | Test the groups in the original columns |

### Harder exercises

1. In Step 3, fit on machines 0 to 39 only. Apply the saved averages, spreads and directions to machines 40 to 59. How much of their spread do two directions keep?
2. Add a sixth column that is a copy of `requests/s`. What happens to the first direction, and to its share?
3. Give machine 17 an error of 40 CPU points instead of 12. Where is it on the map now? What did it do to the directions?

### Interview questions

**What does PCA optimise?**
It finds the direction along which the centred rows spread most. Because kept² + lost² is fixed for every row, that is also the line with the least squared reconstruction error.

**When do you standardise first?**
When the columns have different units. Otherwise the column with the largest numbers wins, and changing a unit changes the answer. With one shared unit, the sizes may carry meaning, and centring is enough.

**Your two components keep 97.5% of the variance. Is that good?**
It says what is kept on average, in units that depend on the scaling. It does not say that the task still works, nor that rare rows survive. I would check the downstream metric and look at the rows with the largest reconstruction error.

**A colleague shows a UMAP plot with five islands and says that we have five customer types. Your answer?**
It is a hypothesis. Islands can be torn or made by the settings, and their sizes and distances are not reliable. Run it with other settings and seeds, then test whether the groups differ in the original columns and matter for a decision.

**How would you shrink a million embeddings?**
Fit PCA on a sample, save it, encode documents and queries with the same fit, and compare recall against the full vectors. Compare with quantization at the same number of bytes.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the steps of PCA, from raw rows to a few numbers per row.

<div slot="answer">

Centre every column (and standardise when the units differ). Build the covariance table. Find the direction of most spread, by multiplying and cutting back to length 1 until it settles. Store each row's dot product with it. For another number, take that spread out and look again.

</div>
</recall-q>
<recall-q id="r2">

Two directions keep 97.5% of the spread. Why can the broken machine still be invisible on the map, and where do you find it?

<div slot="answer">

The share is an average over all rows. The map keeps the pattern most rows share, and a fault breaks that pattern, so it lands in the part thrown away. Look for the largest reconstruction error.

</div>
</recall-q>
<recall-q id="r3">

In a t-SNE plot one island is twice as large as another and far away from it. What do you conclude about the data?

<div slot="answer">

Nothing about size, and perhaps nothing about distance. Each point gets its own bell width, so sizes are evened out, and far is just "not a neighbour". Check in the original columns, and with other settings.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="distill-misread-tsne,sklearn-decomposition,umap-clustering-docs,elements-of-statistical-learning"></res-list>
