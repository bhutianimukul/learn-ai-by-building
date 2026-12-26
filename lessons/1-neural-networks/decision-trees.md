---
id: 1-neural-networks/decision-trees
title: Classical ML 4: decision trees
build: A tree that chooses its own questions by information gain. You grow it, read it as nested ifs, and stop it before it learns single calls by heart.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["probability-distribution-basics", "python-comprehensions"]
widget: decision-trees
sources:
  - scikit-learn 1.10 user guide, Decision Trees | https://scikit-learn.org/stable/modules/tree.html | opened 2026-12-26
  - scikit-learn 1.10, DecisionTreeClassifier | https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeClassifier.html | opened 2026-12-26
  - scikit-learn 1.10 user guide, Ensembles | https://scikit-learn.org/stable/modules/ensemble.html | opened 2026-12-26
  - scikit-learn 1.10 user guide, Permutation feature importance | https://scikit-learn.org/stable/modules/permutation_importance.html | opened 2026-12-26
  - Hastie, Tibshirani and Friedman, The Elements of Statistical Learning (book page) | https://hastie.su.domains/ElemStatLearn/ | 2nd edition
---

A cheap model answers calls, and some answers get rejected. Say the truth is: "it fails when the question is long **and** much is attached". You would write that as two nested `if`s. [Logistic regression](#/l/1-neural-networks/logistic-regression) cannot say it, because it only adds up votes. A [[decision tree|decision-tree]] is nested `if`s, and a short program chooses the questions from your data. You end up with a model that you can read like code.

### What runs on this page

- **Made-up calls.** We planted a rule: a call is hard when it has more than 300 words *and* more than 3,000 attached tokens. Hard calls are rejected 9 times in 10, all others 1 time in 10, drawn at random.
- **Plain Python**, and no language model. The tree grows in your browser.

## Predict

Eight calls, four of them rejected. You may ask one yes/no question to sort them.

- **Question A** gives two groups of four: 3 of 4 rejected, and 1 of 4 rejected.
- **Question B** gives a group of two, both rejected, and a group of six with 2 rejected.

If each group then gets one answer, both questions leave two calls wrong.

<predict-q id="p-question" kind="choice">

Which question would a tree choose?

- A: both groups are the same size
- <span data-correct>B: one group is completely settled</span>
- Neither: two mistakes each, so it is a tie

<div slot="reveal">

**B.** A tree does not count mistakes. It asks how much *uncertainty* is gone. B removes 0.311 bits and A only 0.189. After B, two calls need no further question. You will compute both numbers in step 1.

</div>
</predict-q>

## Play

Each mark is one call. A triangle was rejected, a circle was fine. Three things to try:

1. Find the best first cut by hand. Press **Cut on length** or **Cut on attached**, move the slider and watch the gain. Can you get above 0.25 bits?
2. Now let the tree do it. Move **questions deep** from 1 to 8. When does the score on its own calls rise while the score on new calls falls?
3. Set the depth to 8 and look for very thin areas. How many calls made them?

<branch-bench id="bb"></branch-bench>

The player sends the selected new call down the tree. It stops twice to ask you something.

<flow-player flow="call-down-the-tree" input-from="#bb" title="One call, question by question"></flow-player>

## The idea

### A tree cuts the table into boxes

Each question looks at one column and compares it with one number: `length <= 3?`. The rows that say yes go left, the others right, and each side gets its own next question. Where the questions end is a [[leaf|tree-leaf]]. The leaf remembers which share of its training calls was rejected. That share is the answer for every new call that lands there.

So nothing is multiplied. In the picture a tree is a set of rectangles, one per leaf, each with one number.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="A square cut by a vertical line at length 3, and the right half by a horizontal line at 3. Only the upper right box is mostly rejected.">
  <path class="ink" d="M30 14 L30 190 L280 190"/>
  <path class="ink" d="M150 14 L150 190"/>
  <path class="ink" d="M150 124 L280 124"/>
  <path class="ink hl" d="M156 20 L274 20 L274 118 L156 118 Z"/>
  <text x="64" y="106" font-size="18">9%</text>
  <text x="196" y="76" font-size="18">89%</text>
  <text x="196" y="164" font-size="18">17%</text>
  <text x="102" y="212" font-size="16" class="soft">length ≤ 3?</text>
  <text x="38" y="28" font-size="15" class="soft">attached</text>
</svg>
</figure>

### Which question first?

<catch-up id="probability-distribution-basics">

In this lesson: a group with 72 rejected calls of 200 has the two shares 0.36 and 0.64.

</catch-up>

You need a number for "how mixed is this group". You have one: [entropy](#/l/1-neural-networks/entropy-and-cross-entropy), the average surprise in bits. A group that is half and half has 1 bit. A group where all calls are the same has 0. Three of four has 0.811.

The [[information gain|information-gain]] of a question is the entropy before it, minus the entropy after it. "After" is the average over the two groups, *weighted by their size*. For question A: 1 − 0.811 = 0.189.

<predict-q id="i-weight" kind="number" answer="0.689" tolerance="0.006">

Question B leaves two calls with an entropy of 0, and six calls with an entropy of 0.918. What is the weighted average?

<div slot="reveal">

**0.689**: 2/8 × 0 + 6/8 × 0.918. So the gain is 1 − 0.689 = 0.311. A plain average of the two would give 0.459. That would let a question win by splitting off a single call.

</div>
</predict-q>

### Greedy, then repeat

The program tries every column and every possible cut, takes the one with the largest gain, and does the same again inside each group. It never goes back to reconsider. That is a [[greedy|greedy-algorithm]] search. It is fast and usually good, but not perfect: finding the best tree overall is "known to be NP-complete", as the scikit-learn guide puts it. The second experiment shows what greed can miss.

## Code along

<catch-up id="python-comprehensions">

In this lesson: `[y for row, y in zip(rows, labels) if row[0] <= 3]` picks the labels of all calls with at most 300 words.

</catch-up>

Four steps. Replace each `____` and press **Run**. `CALLS` holds 200 rows `(length in hundreds of words, attached thousands of tokens)`, and `REJECTED` their labels, 1 or 0. `entropy(labels)` is given.

### Step 1: what a question is worth

<py-cell id="s1-gain" title="Step 1 · information gain" uses="branch_lab">
<script type="text/x-python" data-part="starter">
def gain(labels, left, right):
    """Entropy before the question, minus the weighted average after it."""
    after = ____
    return entropy(labels) - after

eight = [1, 1, 1, 1, 0, 0, 0, 0]
print("A:", round(gain(eight, [1, 1, 1, 0], [1, 0, 0, 0]), 3))
print("B:", round(gain(eight, [1, 1], [1, 1, 0, 0, 0, 0]), 3))
</script>
<script type="text/x-python" data-part="solution">
def gain(labels, left, right):
    """Entropy before the question, minus the weighted average after it."""
    after = (len(left) * entropy(left) + len(right) * entropy(right)) / len(labels)
    return entropy(labels) - after

eight = [1, 1, 1, 1, 0, 0, 0, 0]
print("A:", round(gain(eight, [1, 1, 1, 0], [1, 0, 0, 0]), 3))
print("B:", round(gain(eight, [1, 1], [1, 1, 0, 0, 0, 0]), 3))
</script>
<script type="text/x-python" data-part="check">
_b = gain([1, 1, 1, 1, 0, 0, 0, 0], [1, 1], [1, 1, 0, 0, 0, 0])
assert abs(_b - 0.541) > 0.001, "You took the plain average of the two groups. Six calls must count three times as much as two: multiply each entropy by the size of its group and divide by all calls."
assert abs(_b - 0.0817) > 0.001, "You added the two entropies. Weigh each one by the size of its group, and divide by len(labels)."
assert abs(_b - 0.311) < 0.001, f"Question B should gain 0.311 bits. Yours says {_b:.3f}. Weigh entropy(left) by len(left), entropy(right) by len(right), and divide by len(labels)."
assert abs(gain([1, 0], [1], [0]) - 1) < 1e-9, "A question that separates everything gains the whole bit."
</script>
<div data-hint>Each group counts by its size: <code>len(left) * entropy(left)</code>.</div>
<div data-hint><code>(len(left) * entropy(left) + len(right) * entropy(right)) / len(labels)</code></div>
</py-cell>

### Step 2: the best question

Candidate cuts lie halfway between two neighbouring values of a column. Any other cut would sort the calls the same way.

<py-cell id="s2-best" title="Step 2 · try every cut" uses="branch_lab" needs="s1-gain">
<script type="text/x-python" data-part="starter">
def best_cut(rows, labels):
    best = (0, None, None)                                  # gain, column, cut
    for column in range(len(rows[0])):
        values = sorted({row[column] for row in rows})
        for low, high in zip(values, values[1:]):
            cut = (low + high) / 2
            left = ____                                     # labels of the rows that answer yes
            right = [y for row, y in zip(rows, labels) if row[column] > cut]
            gained = gain(labels, left, right)
            if ____:
                best = (gained, column, cut)
    return best

gained, column, cut = best_cut(CALLS, REJECTED)
print(f"{sum(REJECTED)} of {len(REJECTED)} rejected, entropy {entropy(REJECTED):.3f}")
print("best question:", "none was kept" if cut is None else f"{NAMES[column]} <= {cut:g}?", f" gain {gained:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def best_cut(rows, labels):
    best = (0, None, None)                                  # gain, column, cut
    for column in range(len(rows[0])):
        values = sorted({row[column] for row in rows})
        for low, high in zip(values, values[1:]):
            cut = (low + high) / 2
            left = [y for row, y in zip(rows, labels) if row[column] <= cut]
            right = [y for row, y in zip(rows, labels) if row[column] > cut]
            gained = gain(labels, left, right)
            if gained > best[0] + 1e-9:                     # the tiny extra keeps rounding from breaking ties
                best = (gained, column, cut)
    return best

gained, column, cut = best_cut(CALLS, REJECTED)
print(f"{sum(REJECTED)} of {len(REJECTED)} rejected, entropy {entropy(REJECTED):.3f}")
print("best question:", "none was kept" if cut is None else f"{NAMES[column]} <= {cut:g}?", f" gain {gained:.3f}")
</script>
<script type="text/x-python" data-part="check">
_t = best_cut([(1, 5), (2, 9), (3, 1), (4, 6)], [0, 0, 1, 1])
assert _t[1] is not None, "No cut was ever chosen. Keep the new cut when its gain is larger than best[0]."
assert abs(_t[0] - 1) < 1e-9 and _t[1:] == (0, 2.5), f"For four rows whose first column is 1, 2, 3, 4 with labels 0, 0, 1, 1, the best question is column 0 at 2.5, with a gain of 1 bit. Yours is {_t}. Does left hold the labels of the rows with row[column] <= cut, and do you keep the largest gain?"
assert best_cut(CALLS, REJECTED)[1:] == (0, 3.0), f"On the calls the best question is length <= 3. Yours is {best_cut(CALLS, REJECTED)[1:]}."
</script>
<div data-hint><code>left</code> is the line for <code>right</code> with the comparison turned round.</div>
<div data-hint>Keep the cut when <code>gained &gt; best[0]</code>.</div>
</py-cell>

Nobody told the program about 300 words. It found the planted border, `length <= 3`, with a gain of 0.283 bits. The best cut on `attached` alone gains only 0.083.

### Step 3: grow

Ask the best question, divide the calls, and do the same with each part. Stop at a given depth, or when no question gains anything.

<py-cell id="s3-grow" title="Step 3 · a tree is a function that calls itself" uses="branch_lab" needs="s1-gain,s2-best">
<script type="text/x-python" data-part="starter">
def grow(rows, labels, depth):
    node = leaf(labels)                                     # {"count": ..., "share": ...}
    gained, column, cut = best_cut(rows, labels) if depth > 0 else (0, None, None)
    if ____:                                                # nothing gained: this stays a leaf
        return node
    yes = [i for i, row in enumerate(rows) if row[column] <= cut]
    no = [i for i, row in enumerate(rows) if row[column] > cut]
    node["feature"], node["cut"] = column, cut
    node["left"] = grow([rows[i] for i in yes], [labels[i] for i in yes], ____)
    node["right"] = ____
    return node

draw(grow(CALLS, REJECTED, 2))
</script>
<script type="text/x-python" data-part="solution">
def grow(rows, labels, depth):
    node = leaf(labels)                                     # {"count": ..., "share": ...}
    gained, column, cut = best_cut(rows, labels) if depth > 0 else (0, None, None)
    if gained == 0:                                         # nothing gained: this stays a leaf
        return node
    yes = [i for i, row in enumerate(rows) if row[column] <= cut]
    no = [i for i, row in enumerate(rows) if row[column] > cut]
    node["feature"], node["cut"] = column, cut
    node["left"] = grow([rows[i] for i in yes], [labels[i] for i in yes], depth - 1)
    node["right"] = grow([rows[i] for i in no], [labels[i] for i in no], depth - 1)
    return node

draw(grow(CALLS, REJECTED, 2))
</script>
<script type="text/x-python" data-part="check">
_one = grow(CALLS, REJECTED, 1)
assert "cut" in _one, "At depth 1 the tree should ask one question. Return the leaf only when gained is 0."
assert "cut" not in _one["left"], "At depth 1 there is one question and then two leaves. Yours goes on. Pass depth - 1 to the smaller trees."
assert _one["left"]["count"] + _one["right"]["count"] == 200, f"The two parts hold {_one['left']['count']} and {_one['right']['count']} calls. Together they must be 200: the right side gets the rows in `no`."
assert _one["left"]["count"] == 105, f"105 calls have a length of at most 3. Your left side has {_one['left']['count']}."
assert leaves(grow([(1,), (2,)], [1, 1], 5)) == 1, "Two calls with the same label need no question."
</script>
<div data-hint><code>best_cut</code> returns a gain of 0 when no question helps. Compare with that.</div>
<div data-hint>The right side is the line for the left side, with <code>no</code> in place of <code>yes</code>. Both get <code>depth - 1</code>.</div>
</py-cell>

Read it aloud: "longer than 300 words, and more than 3,050 tokens attached: 89% rejected". So the second question on that side is `attached <= 3.05`. That is the planted rule, found from 200 noisy calls, with a cut of 3.05 where we planted 3. The cut under `length <= 3` at 2.25 is not in the planted rule. There the tree divided 105 calls that were all alike, because 17% against 5% looked like something. Keep that in mind for the first experiment.

### Step 4: ask the tree

<py-cell id="s4-ask" title="Step 4 · walk down, then score" uses="branch_lab" needs="s1-gain,s2-best,s3-grow">
<script type="text/x-python" data-part="starter">
def probability(tree, row):
    while "cut" in tree:                                    # a leaf has no cut
        if ____:
            tree = tree["left"]
        else:
            tree = tree["right"]
    return ____

def right_share(tree, rows, labels):
    return sum((probability(tree, row) >= 0.5) == bool(y) for row, y in zip(rows, labels)) / len(rows)

tree = grow(CALLS, REJECTED, 2)
print("a call with 450 words and 6,000 tokens:", round(probability(tree, (4.5, 6)), 2))
print(f"right on its own 200 calls: {right_share(tree, CALLS, REJECTED):.1%}")
print(f"right on 1,000 new calls:   {right_share(tree, NEW_CALLS, NEW_REJECTED):.1%}")
</script>
<script type="text/x-python" data-part="solution">
def probability(tree, row):
    while "cut" in tree:                                    # a leaf has no cut
        if row[tree["feature"]] <= tree["cut"]:
            tree = tree["left"]
        else:
            tree = tree["right"]
    return tree["share"]

def right_share(tree, rows, labels):
    return sum((probability(tree, row) >= 0.5) == bool(y) for row, y in zip(rows, labels)) / len(rows)

tree = grow(CALLS, REJECTED, 2)
print("a call with 450 words and 6,000 tokens:", round(probability(tree, (4.5, 6)), 2))
print(f"right on its own 200 calls: {right_share(tree, CALLS, REJECTED):.1%}")
print(f"right on 1,000 new calls:   {right_share(tree, NEW_CALLS, NEW_REJECTED):.1%}")
</script>
<script type="text/x-python" data-part="check">
_t = {"count": 4, "share": 0.5, "feature": 1, "cut": 3, "left": {"count": 2, "share": 0.1}, "right": {"count": 2, "share": 0.9}}
assert probability(_t, (9, 1)) != 0.9, "This call has 1 in column 1, and 1 <= 3 means left. Yours went right. Compare row[tree['feature']] with tree['cut']."
assert probability(_t, (9, 1)) == 0.1, f"This call lands in the left leaf, whose share is 0.1. Yours returned {probability(_t, (9, 1))}. Return the share of the leaf."
assert probability(_t, (0, 3)) == 0.1, "A value equal to the cut goes left, because the question is <=."
assert probability(_t, (0, 5)) == 0.9, "A call with 5 in column 1 belongs in the right leaf."
</script>
<div data-hint>The column number is <code>tree["feature"]</code>, the number to compare with is <code>tree["cut"]</code>.</div>
<div data-hint><code>row[tree["feature"]] &lt;= tree["cut"]</code>, and at the end <code>tree["share"]</code>.</div>
</py-cell>

90.0% on new calls. The planted rule itself gets 90.0% on them, since one call in ten goes against it at random. So there is nothing left to gain. A straight line, trained as in the logistic regression lesson on the same 200 calls, gets 80.8% (the lesson's script runs it).

## Break it

<break-it id="b1">

**Experiment 1: no limit.** Depth 2 gave 90.0% on new calls. Now the tree may ask as many questions as it likes, until every leaf is pure.

<predict-q id="b1-p" kind="choice">

It will get 100% on its own 200 calls. And on the 1,000 new ones?

- Close to 100%
- About 90%, as before
- <span data-correct>About 83%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · deeper and deeper" uses="branch_lab" needs="s1-gain,s2-best,s3-grow,s4-ask">
<script type="text/x-python" data-part="starter">
print("depth  leaves  own calls  new calls")
for depth in (0, 1, 2, 3, 4, 6, 99):
    tree = grow(CALLS, REJECTED, depth)
    print(f"{depth:>5}{leaves(tree):>8}{right_share(tree, CALLS, REJECTED):>11.1%}{right_share(tree, NEW_CALLS, NEW_REJECTED):>11.1%}")
</script>
</py-cell>

<div slot="why">

**82.8%.** The full tree has 47 leaves, and 30 of them hold only one or two calls. Each of those is a box drawn around an accident: a single easy call that happened to be rejected. New calls that fall into the box inherit the accident.

This is [overfitting](#/l/1-neural-networks/overfitting-and-splits), and a tree does it more eagerly than most models. It can always ask one more question, and on its own data every question seems to help. The probabilities suffer most. A leaf with one call says 0% or 100%, so do not multiply that by money.

The cure is a limit: a depth, or a smallest leaf size. With at least 5 calls per leaf, the same data gives 21 leaves and 90.0% on new calls.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a rule that greed cannot see.** Eight calls and two yes/no columns: was a file attached, was search switched on? An answer is rejected when *exactly one* of the two is true. No noise. Two questions are enough to get all eight right.

<predict-q id="b2-p" kind="choice">

You allow a depth of 5. What does your `grow` return?

- A tree with four leaves, all right
- A tree that is right on six of eight
- <span data-correct>A single leaf that says 50%</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · exactly one of two" uses="branch_lab" needs="s1-gain,s2-best,s3-grow">
<script type="text/x-python" data-part="starter">
print("grow, depth 5:")
draw(grow(EITHER, EITHER_REJECTED, 5), ["file", "search"])

print("\nforce the first question to be 'file', then grow each half:")
for file in (0, 1):
    rows = [row for row in EITHER if row[0] == file]
    labels = [y for row, y in zip(EITHER, EITHER_REJECTED) if row[0] == file]
    print(f"file = {file}")
    draw(grow(rows, labels, 1), ["file", "search"], depth=1)
</script>
</py-cell>

<div slot="why">

Each column alone says nothing. With a file, half are rejected. Without one, half are rejected. So every first question gains exactly 0 bits, and the program stops. Force the useless-looking first question, and the second one settles everything.

A greedy search judges each question alone. It cannot take a step that only pays off later. In real data the balance is rarely this perfect: a little noise gives one column a tiny gain, and the tree stumbles into the right split. But a limit such as "each question must gain at least 0.01" brings the problem back.

What helps: add the column yourself (`file != search`), or let the tree ask a question that gains nothing yet (your `grow` stops there), grow it far and cut it back afterwards, as in Go deeper.

</div>
</break-it>

## In real models

- **As a readable summary of failures.** You have 500 logged calls with a pass/fail label and some columns: length, language, tool used, number of turns. Fit a tree of depth 2 or 3 and read it. It points to *where* failures gather, in words that a colleague can check. Treat the result as a lead, not as proof: the 2.25 in step 3 shows how a tree reports a border that is not there. [Error analysis](#/l/11-evals/error-analysis-name-and-count) is the slower way, which also tells you why.
- **As one of hundreds.** A single tree is rarely the final model. Averaged over many it is a [[random forest|random-forest]]. Added up one after the other, each correcting the last, it is [gradient boosting](#/l/1-neural-networks/gradient-boosting), the next lesson.
- **Not inside a language model.** A transformer has no such questions in it. Trees belong beside it, on tables: routing, fraud checks, spam, ranking.

<right-now checked="2026-12-26">

**The library version, scikit-learn 1.10.** <claim-tag kind="documented"></claim-tag>

| Setting of `DecisionTreeClassifier` | Default | Why you care |
|---|---|---|
| `max_depth` | `None` | No limit: Experiment 1 is the default. The guide suggests 3 to begin with |
| `min_samples_leaf` | 1 | A leaf may hold a single call. The guide says to try 5 first, and that 1 is often best when there are only a few classes |
| `criterion` | `"gini"` | A close relative of entropy. `"entropy"` is what you built |
| `ccp_alpha` | 0.0 | Pruning is off |
| `random_state` | `None` | Ties are broken at random, so two runs may give different trees |

We read the pages and did not run the library. Sources: [DecisionTreeClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeClassifier.html) · [Decision Trees](https://scikit-learn.org/stable/modules/tree.html)

</right-now>

**What to do with this as an engineer**

1. Always set a limit, and choose it on kept-aside data.
2. Read the first two or three questions. If one is a column that should not matter, or should not be known yet, you have found a [leak](#/l/1-neural-networks/overfitting-and-splits).
3. Use one tree to explain. Use many trees to predict.

## Go deeper

### Entropy or Gini?

The [[Gini impurity|gini-impurity]] of a group with a share `p` of rejected calls is `2 * p * (1 - p)`. It is the chance that two calls drawn from the group (putting the first back) have different labels. Like entropy it is 0 for a pure group and largest at one half.

$$H = -\sum_k p_k \log_2 p_k \qquad\qquad G = \sum_k p_k\,(1 - p_k)$$

`k` runs over the labels, here two. For the Predict question, Gini falls by 0.125 with A and by 0.167 with B, so it also prefers B. Counting mistakes would call it a tie. That is the point of both measures: they reward a pure group before it changes any decision, because the next question will profit from it. Between the two of them the choice seldom matters much. Gini needs no logarithm.

### What does not matter to a tree, and what does

A question only uses the *order* of a column. So write length in words instead of hundreds, or replace the attached amount `x` by `2 ** x`. The tree has the same 47 leaves and gives the same answer on all 200 of its calls. You need no scaling, and one huge outlier does no harm. In linear and logistic regression both would matter.

What does matter is the direction of the border. Every cut is parallel to an axis. Take a simple slanted rule without noise, "rejected when length + attached is above 7". A line describes it exactly. The tree builds a staircase of 15 leaves out of 200 calls and gets 94.0% of the new ones. If you know that a sum or a ratio matters, such as tokens per second, give the tree that column.

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="Left: a slanted border that a tree approximates with a staircase. Right: a corner that a tree describes with two cuts.">
  <path class="ink" d="M24 14 L24 130 L190 130"/>
  <path class="ink" d="M40 24 L176 124"/>
  <path class="ink hl" d="M40 24 L40 44 L68 44 L68 64 L96 64 L96 86 L124 86 L124 106 L152 106 L152 124"/>
  <text x="24" y="156" font-size="16">slanted: 15 leaves</text>
  <path class="ink" d="M254 14 L254 130 L420 130"/>
  <path class="ink hl" d="M330 16 L330 84 L418 84"/>
  <text x="254" y="156" font-size="16">a corner: two cuts</text>
</svg>
</figure>

### A tree cannot continue a trend

A leaf answers with an average of what it has seen. A call with 5,000 words lands in the same leaf as one with 600 and gets the same answer. The guide's words: tree predictions are "piecewise constant" and "not good at extrapolation". For a value that keeps growing, that is a real limit. The next lesson shows it with numbers.

### Exercise: cut the tree back

Stopping early has the weakness of Experiment 2: it may stop just before a good question. [[Pruning|tree-pruning]] goes the other way. Grow the full tree, then go through it from the bottom, with kept-aside calls. Replace a branch by a plain leaf whenever the leaf makes no more mistakes on those calls.

<py-cell id="d1-prune" title="Exercise · prune with kept-aside calls" uses="branch_lab" needs="s1-gain,s2-best,s3-grow,s4-ask">
<script type="text/x-python" data-part="starter">
ASIDE, ASIDE_REJECTED = make_calls(200, 3)                  # neither the tree nor the final score sees these

def prune(node, rows, labels):
    plain = {"count": node["count"], "share": node["share"]}
    if "cut" not in node or not rows:                       # a leaf, or no kept-aside call comes here
        return plain
    yes = [(r, y) for r, y in zip(rows, labels) if r[node["feature"]] <= node["cut"]]
    no = [(r, y) for r, y in zip(rows, labels) if r[node["feature"]] > node["cut"]]
    node = {**node,
            "left": prune(node["left"], [r for r, _ in yes], [y for _, y in yes]),
            "right": ____}
    if ____:                                                # the plain leaf is at least as good
        return plain
    return node

full = grow(CALLS, REJECTED, 99)
small = prune(full, ASIDE, ASIDE_REJECTED)
print("leaves:", leaves(full), "->", leaves(small))
print(f"right on new calls: {right_share(full, NEW_CALLS, NEW_REJECTED):.1%} -> {right_share(small, NEW_CALLS, NEW_REJECTED):.1%}")
draw(small)
</script>
<script type="text/x-python" data-part="solution">
ASIDE, ASIDE_REJECTED = make_calls(200, 3)                  # neither the tree nor the final score sees these

def prune(node, rows, labels):
    plain = {"count": node["count"], "share": node["share"]}
    if "cut" not in node or not rows:                       # a leaf, or no kept-aside call comes here
        return plain
    yes = [(r, y) for r, y in zip(rows, labels) if r[node["feature"]] <= node["cut"]]
    no = [(r, y) for r, y in zip(rows, labels) if r[node["feature"]] > node["cut"]]
    node = {**node,
            "left": prune(node["left"], [r for r, _ in yes], [y for _, y in yes]),
            "right": prune(node["right"], [r for r, _ in no], [y for _, y in no])}
    if right_share(plain, rows, labels) >= right_share(node, rows, labels):    # the plain leaf is at least as good
        return plain
    return node

full = grow(CALLS, REJECTED, 99)
small = prune(full, ASIDE, ASIDE_REJECTED)
print("leaves:", leaves(full), "->", leaves(small))
print(f"right on new calls: {right_share(full, NEW_CALLS, NEW_REJECTED):.1%} -> {right_share(small, NEW_CALLS, NEW_REJECTED):.1%}")
draw(small)
</script>
<script type="text/x-python" data-part="check">
_p = prune(grow(CALLS, REJECTED, 99), ASIDE, ASIDE_REJECTED)
assert leaves(_p) != 1, "Everything was cut away. Compare the plain leaf with the branch on the kept-aside rows, and keep the branch when it is better."
assert leaves(_p) < 40, f"Your tree still has {leaves(_p)} leaves. Return the plain leaf when right_share(plain, ...) is at least right_share(node, ...)."
assert leaves(_p) == 3, f"Three leaves should remain. Yours has {leaves(_p)}. A tie goes to the plain leaf (>=), and both sides must be pruned first, each with its own rows."
</script>
<div data-hint>The right side is pruned like the left, with the pairs in <code>no</code>.</div>
<div data-hint><code>right_share(plain, rows, labels) &gt;= right_share(node, rows, labels)</code></div>
</py-cell>

From 47 leaves to 3, and from 82.8% to 90.0%. What remains is the planted rule, and the false border at 2.25 is gone. The price is 200 labelled calls that you could not grow with. scikit-learn prunes in another way: a branch must pay a fixed price, `ccp_alpha`, for each of its leaves. You choose that price by [cross-validation](#/l/1-neural-networks/overfitting-and-splits).

### Trees are nervous, and why averaging helps

Draw 200 fresh calls from the same rule, twelve times. The first question is always on length, with a cut between 2.95 and 3.35. The second question on the easy side is a different one nearly every time: it is noise. Fully grown trees get between 74.1% and 84.9% on new calls, and trees of depth 2 between 86.6% and 90.0%. The guide says the same: small variations in the data "might result in a completely different tree".

A forest turns this into a strength. Grow 50 full trees, each on 200 calls drawn *with replacement* from the original 200, so that each tree sees a slightly different table. Then average their shares. In the lesson's script one such tree gets 81.1% on average, and the 50 together 87.8%. The trees make different accidents, and accidents that disagree cancel. The rule they share does not.

It is the idea of [asking several times and voting](#/l/10-agents/pattern-parallel-and-voting). The limit is the same too: voters who make the *same* mistake do not cancel. That is why forests usually also hide some columns from each split. Here a depth of 2 still beats the forest, because the planted rule has exactly two questions. Real tables are seldom that kind.

### Exercise: a tree for numbers

To predict a number, such as seconds, change two things. A leaf answers with the *average* of its values. And a good question is one that leaves small squared misses around the two averages.

<py-cell id="d2-numbers" title="Exercise · cut a list of numbers" uses="branch_lab">
<script type="text/x-python" data-part="starter">
def misses(values):
    """Squared distances from the average, added up."""
    middle = sum(values) / len(values)
    return ____

def best_number_cut(xs, ys):
    best = (misses(ys), None)                               # what is left over, and the cut
    points = sorted(set(xs))
    for low, high in zip(points, points[1:]):
        cut = (low + high) / 2
        left = [y for x, y in zip(xs, ys) if x <= cut]
        right = [y for x, y in zip(xs, ys) if x > cut]
        left_over = ____
        if left_over < best[0]:
            best = (left_over, cut)
    return best

attached = [1, 2, 3, 4, 5, 6, 7, 8]
seconds = [2, 2, 3, 3, 9, 9, 10, 10]
print("before any question:", misses(seconds))
print("best (left over, cut):", best_number_cut(attached, seconds))
</script>
<script type="text/x-python" data-part="solution">
def misses(values):
    """Squared distances from the average, added up."""
    middle = sum(values) / len(values)
    return sum((v - middle) ** 2 for v in values)

def best_number_cut(xs, ys):
    best = (misses(ys), None)                               # what is left over, and the cut
    points = sorted(set(xs))
    for low, high in zip(points, points[1:]):
        cut = (low + high) / 2
        left = [y for x, y in zip(xs, ys) if x <= cut]
        right = [y for x, y in zip(xs, ys) if x > cut]
        left_over = misses(left) + misses(right)
        if left_over < best[0]:
            best = (left_over, cut)
    return best

attached = [1, 2, 3, 4, 5, 6, 7, 8]
seconds = [2, 2, 3, 3, 9, 9, 10, 10]
print("before any question:", misses(seconds))
print("best (left over, cut):", best_number_cut(attached, seconds))
</script>
<script type="text/x-python" data-part="check">
assert misses([1, 3]) != 0, "The plain distances from the average always add up to 0. Square them."
assert misses([1, 3]) == 2, f"The average of 1 and 3 is 2, and both are 1 away: 1 + 1 = 2. Yours is {misses([1, 3])}. Add the squares, do not average them."
_c = best_number_cut([1, 2, 3, 4, 5, 6, 7, 8], [2, 2, 3, 3, 9, 9, 10, 10])
assert _c[1] == 4.5 and abs(_c[0] - 2) < 1e-9, f"The best cut is at 4.5 and leaves 1 + 1 = 2. Yours is {_c}. Add the misses of both sides."
</script>
<div data-hint>For each value: distance from <code>middle</code>, squared. Then the sum.</div>
<div data-hint>What is left over is <code>misses(left) + misses(right)</code>. The sums already count each row once, so no weights are needed.</div>
</py-cell>

One question at 4.5 takes the squared misses from 100 to 2. The two leaves answer 2.5 and 9.5. You need this tree in the next lesson, where hundreds of them are fitted to what the others left over.

### Which column matters?

Add up the gain of every question, column by column, and you get the usual "feature importance". It has a trap. We gave the full tree two useless columns: a random id, and a coin toss. The id collected **17.8%** of all gain, and the coin 8.5%. An id has nearly 200 different values, so somewhere there is a cut that fits an accident. The guide calls this measure "strongly biased" towards columns with many different values.

The honest test uses *new* calls. Shuffle one column and see how much the score falls. From 79.1%, shuffling length costs 19.2 points, attached 11.7, the id 0.9, and shuffling the coin even raises the score by 0.3. It is called permutation importance. (Note also the 79.1%: the two useless columns made the full tree worse than its earlier 82.8%.)

### Missing values and categories

Some rows have no value in a column. Simple ways: send them to the larger side, or fill in a value that cannot occur, such as −1, so that a question can single them out. scikit-learn's trees have "built-in support for missing values". For a category such as `language`, make one yes/no column per value, or let the library group the values. Writing 1, 2, 3 for them invents an order, and the tree will cut along it.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| 100% on training rows | No limit, which is the library default | Print the leaves and the smallest leaf |
| The first question is an id, a date or a status | A leak, or a column that numbers the rows | Remove it and compare on new rows |
| Different trees on every run | Ties broken at random, or no fixed seed | Fix `random_state`. Compare the first questions |
| Probabilities of exactly 0 or 1 | Leaves with a handful of rows | Raise the smallest leaf size |
| Good offline, flat answers in production | Inputs beyond the training range | Log the range of each column at training time |
| `RecursionError`, or a tree that never ends | A cut that leaves one side empty | Cut only between two different values |

### In production

- **Answers cost a few comparisons.** Our depth-2 tree asks two questions. The tree is data: a small JSON file that you can version, diff and ship in any language.
- **Growing costs more.** Your `best_cut` counts the whole group again for each cut. Libraries sort each column once and move the border row by row, updating two counters.
- **Store the size of the leaf with the answer.** "89%, from 65 calls" and "100%, from 1 call" deserve different handling.

### Harder exercises

1. Add a smallest leaf size to `best_cut`. Which value gives the best score on `NEW_CALLS`, and why must you not pick it there?
2. Replace `entropy` by the Gini impurity. Does the depth-2 tree change?
3. Give each leaf the share `(rejected + 1) / (count + 2)`. What does a leaf with one rejected call say now? Compare the [loss](#/l/1-neural-networks/loss-functions) on new calls before and after.

### Interview questions

**Why entropy, and not simply the number of mistakes?**
Counting mistakes misses progress that has not yet changed a decision. In the Predict question both splits leave two mistakes, but one makes a pure group. Entropy and Gini reward it, and the next question profits.

**How do you stop a tree from overfitting?**
Limit the depth or the leaf size, or grow it fully and prune it with kept-aside data. In this lesson all three brought 82.8% back to 90.0%. The other way is to average many trees or to boost small ones.

**When is a tree better than logistic regression?**
When columns only matter together, when effects have sharp borders, or when the columns have wild scales. In this lesson it was 90.0% against 80.8%. When the effects add up smoothly, or you must continue a trend, the line is better and needs less data.

**A colleague shows that user id is the third most important feature. What do you say?**
Ask how importance was measured. Summed gain on training data favours columns with many values: here a random id got 17.8%. Shuffle the column on new data. If the score does not fall, drop it. If it does fall, ask whether new users will have an id the tree has seen.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How does a tree choose its next question? Name the measure and say why group sizes matter.

<div slot="answer">

It tries every column and every cut, and takes the largest information gain: the entropy before, minus the average entropy of the two groups after, weighted by their sizes. Without the weights, splitting off a single call would look like a great success.

</div>
</recall-q>
<recall-q id="r2">

Your tree is right on 100% of its training rows. What has happened, and what are three ways to deal with it?

<div slot="answer">

It has drawn boxes around single rows, accidents included. Limit the depth or the smallest leaf, prune it back with kept-aside rows, or average many trees.

</div>
</recall-q>
<recall-q id="r3">

Name one thing a tree does not care about and a line does, and one thing that is easy for a line and hard for a tree.

<div slot="answer">

A tree does not care about units, scales or outliers in a column: only the order counts. A slanted border is easy for a line, and costs a tree a staircase of leaves. Continuing a trend beyond the data is also a job for the line.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sklearn-decision-trees,sklearn-permutation-importance,elements-of-statistical-learning"></res-list>
