---
id: 1-neural-networks/gradient-boosting
title: Classical ML 5: gradient boosting
build: Gradient boosting from small trees. It predicts how many seconds a call will take, and each tree corrects what the ones before it left over. You choose the number of trees and see why it does well on tables.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["slope-by-nudging", "python-zip-enumerate"]
widget: gradient-boosting
sources:
  - Chen and Guestrin, XGBoost: A Scalable Tree Boosting System | https://arxiv.org/abs/1603.02754 | 2016
  - Grinsztajn, Oyallon and Varoquaux, Why do tree-based models still outperform deep learning on tabular data? | https://arxiv.org/abs/2207.08815 | 2022-07-18
  - scikit-learn 1.10 user guide, Ensembles | https://scikit-learn.org/stable/modules/ensemble.html | opened 2026-12-26
  - scikit-learn 1.10, HistGradientBoostingClassifier | https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.HistGradientBoostingClassifier.html | opened 2026-12-26
  - XGBoost parameters (stable documentation) | https://xgboost.readthedocs.io/en/stable/parameter.html | opened 2026-12-26
  - Uber, DeepETA: How Uber Predicts Arrival Times Using Deep Learning | https://www.uber.com/en-GB/blog/deepeta-how-uber-predicts-arrival-times/ | 2022-02-10
---

You want to tell a user "about 12 seconds" before a call starts. You have a table: output tokens, attached tokens, hour, cached or not, and how long each call took. One [decision tree](#/l/1-neural-networks/decision-trees) gives a rough answer. [[Gradient boosting|gradient-boosting]] starts with a rough answer, looks at what is still wrong, and fits a small tree to *that*. Then it does it again, hundreds of times. On ordinary tables this simple loop is still very hard to beat.

### What runs on this page

- **Made-up calls** with a planted rule: 1 second, plus 1 per hundred output tokens (1.8 between 14:00 and 18:00), plus 0.8 per thousand attached tokens *unless they are cached*, plus luck. One simplification: before a real call you do not know its output length. You would use your token limit or an estimate.
- **Plain Python**, and no language model. The trees are trained in your browser. The tree for numbers is supplied: you built its core in the previous lesson.

## Predict

So far your model guesses 10 seconds for a call. The call took 18. The next tree was fitted to what was left over, and puts this call in a leaf that says +6. The learning rate is 0.1.

<predict-q id="p-step" kind="number" answer="10.6" tolerance="0.001">

What is the new guess?

<div slot="reveal">

**10.6**: 10 + 0.1 × 6. Two things may surprise you. The leaf says +6 and not +8, because it is the average leftover of *all* calls in that leaf. And you take only a tenth of the step, on purpose. Many small steps end up better than a few big ones. You will measure that in the first experiment.

</div>
</predict-q>

## Play

Here there is one column only: the hour of the day. Above you see 80 calls and the guess so far. Below is what is left over, and dashed the next tree. Three things to try:

1. Press **Add a tree** ten times. Watch the step in the lower picture move into the upper one, a tenth at a time.
2. Set the rate to 1 and the depth to 3, and move **Trees** from 1 to 100. What does the miss on new calls do?
3. Go back to 0.1 and depth 2, and find the number of trees with the smallest miss on new calls.

<stage-bench id="sb"></stage-bench>

The player follows the selected call through three rounds. It stops once to ask you something.

<flow-player flow="leftover-rounds" input-from="#sb" title="One call, three rounds"></flow-player>

## The idea

### Fit the leftovers

<catch-up id="python-zip-enumerate">

In this lesson: `[y - g for y, g in zip(values, guesses)]` is one leftover per call.

</catch-up>

The whole method fits in five lines:

```python
guesses = [average(values)] * len(values)
for _ in range(rounds):
    left_over = [y - g for y, g in zip(values, guesses)]
    tree = grow(rows, left_over)                      # a small one, 1 to 6 questions deep
    guesses = [g + rate * answer(tree, row) for g, row in zip(guesses, rows)]
```

Statisticians call the leftover a [[residual]]. The model is the starting average plus all the trees, each multiplied by the same [[learning rate|learning-rate]]. To predict, you walk down every tree and add up.

Each tree alone is weak: with two questions it can only say four different things. The sum of many can say a great deal. A model made of several models is an [[ensemble]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Guess, then what is left over, then a small tree fitted to it, a tenth of it added to the guess, and round again.">
  <text x="20" y="36" font-size="19">guess</text>
  <path class="ink" d="M76 30 L128 30 M118 23 L130 30 L118 37"/>
  <text x="140" y="36" font-size="19">what is left over</text>
  <path class="ink" d="M206 48 L206 88 M199 78 L206 90 L213 78"/>
  <text x="140" y="114" font-size="19">small tree fits it</text>
  <path class="ink" d="M130 108 L62 108 L62 52 M55 62 L62 50 L69 62"/>
  <text x="20" y="140" font-size="18">+ 0.1 ×</text>
  <path class="ink hl" d="M18 148 C40 152 64 146 84 150"/>
  <text x="20" y="196" font-size="16" class="soft">again, hundreds of times</text>
</svg>
</figure>

### Why "gradient"

<catch-up id="slope-by-nudging">

In this lesson: the loss of one call is half its squared miss. With a guess of 10 and a truth of 18, raising the guess by a little lowers that loss by 8 times as much.

</catch-up>

Take ½ × (truth − guess)² as the loss of one call. Its slope with respect to the *guess* is `guess − truth`. The step against the slope is `truth − guess`: the leftover. So each round is a step of [gradient descent](#/l/1-neural-networks/gradient-descent). In a network the step moves the weights. Here it moves the guesses, and a tree is needed so that calls you have never seen get a step too.

With another [loss](#/l/1-neural-networks/loss-functions) the recipe stays, and only the list that the tree is fitted to changes. In Go deeper you do this for yes/no labels.

<predict-q id="i-forest" kind="choice">

A random forest also adds up many trees. What is the difference?

- A forest uses only yes/no labels
- <span data-correct>The trees of a forest do not know of each other. Here each one depends on all before it</span>
- A forest needs a learning rate for each tree

<div slot="reveal">

A forest grows big trees independently and averages them, so that their accidents cancel. Boosting grows small ones in a row, each repairing the rest. You can grow a forest in parallel. You cannot grow boosting rounds in parallel. And more trees do not make a forest overfit in the way that more rounds of boosting can.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. `ROWS` holds 300 calls `(output, attached, hour, cached)` with output in hundreds of tokens and attached text in thousands, and `SECONDS` how long each took. `grow_numbers(rows, values, depth)` and `answer(tree, row)` are given. `typical_miss` is the root of the average squared miss, in seconds.

### Step 1: one round

<py-cell id="s1-round" title="Step 1 · leftovers, a tree, a small step" uses="stage_lab">
<script type="text/x-python" data-part="starter">
def one_round(rows, values, guesses, rate, depth):
    left_over = ____                                        # one number per call
    tree = grow_numbers(rows, left_over, depth)
    new = ____
    return tree, new

start = [average(SECONDS)] * len(SECONDS)
tree, after = one_round(ROWS, SECONDS, start, 0.1, 2)
draw(tree)
print("\ntypical miss, average only:", round(typical_miss(start, SECONDS), 2))
print("typical miss, one tree:   ", round(typical_miss(after, SECONDS), 2))
</script>
<script type="text/x-python" data-part="solution">
def one_round(rows, values, guesses, rate, depth):
    left_over = [y - g for y, g in zip(values, guesses)]    # one number per call
    tree = grow_numbers(rows, left_over, depth)
    new = [g + rate * answer(tree, row) for g, row in zip(guesses, rows)]
    return tree, new

start = [average(SECONDS)] * len(SECONDS)
tree, after = one_round(ROWS, SECONDS, start, 0.1, 2)
draw(tree)
print("\ntypical miss, average only:", round(typical_miss(start, SECONDS), 2))
print("typical miss, one tree:   ", round(typical_miss(after, SECONDS), 2))
</script>
<script type="text/x-python" data-part="check">
_x = [(i,) for i in range(10)]
_y = [0] * 5 + [10] * 5
_t, _g = one_round(_x, _y, [5] * 10, 0.1, 1)
assert answer(_t, (0,)) != 5, "The leftovers have the wrong sign. It is the truth minus the guess, so that adding the tree moves the guess towards the truth."
assert abs(answer(_t, (0,)) + 5) < 1e-9, f"Five calls took 0 seconds and the guess was 5, so their leaf should say -5. Yours says {answer(_t, (0,))}. Fit the tree to y - g."
assert abs(_g[0] - 0) > 1e-9, "You took the whole step. Multiply the tree's answer by the rate."
assert abs(_g[0] - 4.5) < 1e-9 and abs(_g[9] - 5.5) < 1e-9, f"From a guess of 5 and a leaf of -5, a rate of 0.1 leads to 4.5. Yours is {_g[0]}. New guess = old guess + rate * answer(tree, row)."
</script>
<div data-hint>Leftover: <code>y - g</code> for each pair of <code>zip(values, guesses)</code>.</div>
<div data-hint><code>[g + rate * answer(tree, row) for g, row in zip(guesses, rows)]</code></div>
</py-cell>

The first tree only asks about output tokens: that explains most. The miss falls from 4.46 to 4.20. Not much yet.

### Step 2: many rounds

<py-cell id="s2-boost" title="Step 2 · the loop" uses="stage_lab" needs="s1-round">
<script type="text/x-python" data-part="starter">
def boost(rows, values, rounds, rate, depth):
    start = average(values)
    guesses, trees = [start] * len(rows), []
    for _ in range(rounds):
        tree, guesses = ____                                # one round from step 1
        ____                                                # keep the tree
    return start, rate, trees

for rounds in (0, 10, 30, 100):
    start, rate, trees = boost(ROWS, SECONDS, rounds, 0.1, 2)
    asked = sorted({COLUMNS[t["feature"]] for t in trees})
    print(f"{rounds:>4} trees. First questions so far: {', '.join(asked) or 'none'}")
</script>
<script type="text/x-python" data-part="solution">
def boost(rows, values, rounds, rate, depth):
    start = average(values)
    guesses, trees = [start] * len(rows), []
    for _ in range(rounds):
        tree, guesses = one_round(rows, values, guesses, rate, depth)    # one round from step 1
        trees.append(tree)                                  # keep the tree
    return start, rate, trees

for rounds in (0, 10, 30, 100):
    start, rate, trees = boost(ROWS, SECONDS, rounds, 0.1, 2)
    asked = sorted({COLUMNS[t["feature"]] for t in trees})
    print(f"{rounds:>4} trees. First questions so far: {', '.join(asked) or 'none'}")
</script>
<script type="text/x-python" data-part="check">
_x, _y = [(i,) for i in range(10)], [0] * 5 + [10] * 5
_s, _r, _t = boost(_x, _y, 2, 0.1, 1)
assert len(_t) == 2, f"Two rounds make two trees. Yours kept {len(_t)}. Append the tree in every round."
assert abs(answer(_t[1], (0,)) + 5) > 1e-9, "The second tree is the same as the first, so it saw the same leftovers. Hand the current guesses to one_round, not the start."
assert abs(answer(_t[1], (0,)) + 4.5) < 1e-9, f"After one round the guess is 4.5, so the second tree should say -4.5. Yours says {answer(_t[1], (0,))}."
</script>
<div data-hint><code>one_round</code> returns the tree and the new guesses. Give it the guesses you have now.</div>
<div data-hint><code>one_round(rows, values, guesses, rate, depth)</code> and <code>trees.append(tree)</code></div>
</py-cell>

At first every tree begins with the output tokens. Once that is mostly explained, other columns are what is left, and the trees turn to them. Nobody planned that order. The leftovers did.

### Step 3: predict a new call

<py-cell id="s3-predict" title="Step 3 · add up all the trees" uses="stage_lab" needs="s1-round,s2-boost">
<script type="text/x-python" data-part="starter">
def predict(model, row):
    start, rate, trees = model
    return ____

def score(guess):
    return typical_miss([guess(row) for row in NEW_ROWS], NEW_SECONDS)

model = boost(ROWS, SECONDS, 100, 0.1, 2)
one_tree = grow_numbers(ROWS, SECONDS, 6)
print("typical miss on 1,000 new calls")
print("  the average:           ", round(score(lambda row: average(SECONDS)), 2))
print("  one tree, 6 deep:      ", round(score(lambda row: answer(one_tree, row)), 2))
print("  100 small trees:       ", round(score(lambda row: predict(model, row)), 2))
</script>
<script type="text/x-python" data-part="solution">
def predict(model, row):
    start, rate, trees = model
    return start + rate * sum(answer(tree, row) for tree in trees)

def score(guess):
    return typical_miss([guess(row) for row in NEW_ROWS], NEW_SECONDS)

model = boost(ROWS, SECONDS, 100, 0.1, 2)
one_tree = grow_numbers(ROWS, SECONDS, 6)
print("typical miss on 1,000 new calls")
print("  the average:           ", round(score(lambda row: average(SECONDS)), 2))
print("  one tree, 6 deep:      ", round(score(lambda row: answer(one_tree, row)), 2))
print("  100 small trees:       ", round(score(lambda row: predict(model, row)), 2))
</script>
<script type="text/x-python" data-part="check">
_m = (5, 0.1, [{"value": -5}, {"value": -4.5}])
_p = predict(_m, (0,))
assert abs(_p + 0.95) > 1e-9, "You forgot the start. The trees only hold corrections to it."
assert abs(_p + 4.5) > 1e-9, "The trees were trained to be taken at the learning rate. Multiply their sum by rate."
assert abs(_p - 4.05) < 1e-9, f"With a start of 5, a rate of 0.1 and two leaves of -5 and -4.5, the guess is 5 - 0.95 = 4.05. Yours is {_p}."
</script>
<div data-hint>Start, plus rate times the sum of <code>answer(tree, row)</code> over all trees.</div>
</py-cell>

From 1.95 seconds with one tree to 1.40 with a hundred small ones. The planted rule itself misses by 0.99, because of the luck in the data. Nothing can do better than that.

### Step 4: how many trees?

More rounds always lower the miss on the training calls. So the training calls cannot tell you when to stop. A second set can: `ASIDE` holds 300 calls that no tree has seen.

<py-cell id="s4-count" title="Step 4 · stop at the right time" uses="stage_lab" needs="s1-round,s2-boost">
<script type="text/x-python" data-part="starter">
def curve(model, rows, values):
    """The typical miss after 0, 1, 2, ... trees."""
    start, rate, trees = model
    guesses = [start] * len(rows)
    misses = [typical_miss(guesses, values)]
    for tree in trees:
        guesses = ____                                      # add this one tree
        misses.append(typical_miss(guesses, values))
    return misses

model = boost(ROWS, SECONDS, 300, 0.1, 2)
own, aside, new = curve(model, ROWS, SECONDS), curve(model, ASIDE, ASIDE_SECONDS), curve(model, NEW_ROWS, NEW_SECONDS)
best = ____                                                 # the number of trees you would ship
print("trees   own  aside    new")
for k in (0, 10, 30, 100, best, 300):
    print(f"{k:>5}{own[k]:>6.2f}{aside[k]:>7.2f}{new[k]:>7.2f}", "  <- best" if k == best else "")
</script>
<script type="text/x-python" data-part="solution">
def curve(model, rows, values):
    """The typical miss after 0, 1, 2, ... trees."""
    start, rate, trees = model
    guesses = [start] * len(rows)
    misses = [typical_miss(guesses, values)]
    for tree in trees:
        guesses = [g + rate * answer(tree, row) for g, row in zip(guesses, rows)]    # add this one tree
        misses.append(typical_miss(guesses, values))
    return misses

model = boost(ROWS, SECONDS, 300, 0.1, 2)
own, aside, new = curve(model, ROWS, SECONDS), curve(model, ASIDE, ASIDE_SECONDS), curve(model, NEW_ROWS, NEW_SECONDS)
best = aside.index(min(aside))                              # the number of trees you would ship
print("trees   own  aside    new")
for k in (0, 10, 30, 100, best, 300):
    print(f"{k:>5}{own[k]:>6.2f}{aside[k]:>7.2f}{new[k]:>7.2f}", "  <- best" if k == best else "")
</script>
<script type="text/x-python" data-part="check">
_c = curve((5, 0.1, [{"value": -5}, {"value": -4.5}]), [(0,)], [0])
assert len(_c) == 3 and abs(_c[2] - 4.05) < 1e-9, f"With a start of 5 and leaves of -5 and -4.5 at a rate of 0.1, the guesses are 5, 4.5 and 4.05, and the truth is 0. Your misses are {[round(v, 3) for v in _c]}. Add rate * answer(tree, row) to each guess."
assert best != own.index(min(own)), "You asked the training calls. They always vote for more trees. Ask the kept-aside ones."
assert best != new.index(min(new)), "Do not choose on the new calls: they are for the final score, and choosing on them makes it too good."
assert best == aside.index(min(aside)), f"The smallest miss on the kept-aside calls is after {aside.index(min(aside))} trees. Yours is {best}."
</script>
<div data-hint>The new guesses are the line from step 1.</div>
<div data-hint>The position of the smallest value in a list: <code>aside.index(min(aside))</code>.</div>
</py-cell>

272 trees, and a typical miss of 1.33 on new calls. Look at the last rows. From 100 to 300 trees the own miss falls from 1.02 to 0.76 while the other two hardly move. That gap is learning by heart, and it is mild here because the steps are small. Libraries can stop by themselves when the kept-aside score has not improved for some rounds: [[early stopping|early-stopping]].

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="The miss on own calls keeps falling with more trees. The miss on kept-aside calls falls, then stays flat. Stop where it is lowest.">
  <path class="ink" d="M30 14 L30 130 L420 130"/>
  <path class="ink" d="M36 20 C70 86 120 106 410 122"/>
  <path class="ink hl" d="M36 20 C70 70 120 84 270 86 C330 86 380 85 410 82"/>
  <path class="ink" d="M270 92 L270 130" stroke-dasharray="4 5"/>
  <text x="296" y="74" font-size="16">kept aside</text>
  <text x="330" y="112" font-size="16">own</text>
  <text x="232" y="154" font-size="16">stop here</text>
  <text x="30" y="154" font-size="16" class="soft">trees →</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: take the whole step.** Why crawl at a rate of 0.1? Take a rate of 1, with trees 3 deep, so that every tree repairs all it can at once.

<predict-q id="b1-p" kind="choice">

After 200 trees, how does the fast model compare on *new* calls?

- The same: both had time to finish
- Better: it learned more per tree
- <span data-correct>Worse, although it is almost perfect on its own calls</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · rate 1 against rate 0.1" uses="stage_lab" needs="s1-round,s2-boost,s4-count">
<script type="text/x-python" data-part="starter">
runs = {}
for rate in (1, 0.1):
    m = boost(ROWS, SECONDS, 200, rate, 3)
    runs[rate] = curve(m, ROWS, SECONDS), curve(m, NEW_ROWS, NEW_SECONDS)

print("        rate 1       rate 0.1")
print("trees   own   new    own   new")
for k in (1, 5, 20, 50, 200):
    print(f"{k:>5}{runs[1][0][k]:>6.2f}{runs[1][1][k]:>6.2f}{runs[0.1][0][k]:>7.2f}{runs[0.1][1][k]:>6.2f}")
</script>
</py-cell>

<div slot="why">

**1.66 against 1.35 on new calls.** On its own calls it is 0.04 against 0.57: the fast model knows the luck of its 300 calls by heart. The fast model is best after about five trees, at 1.49, and gets worse from there.

A tree's split is partly signal and partly accident. At a rate of 1 the accident goes in at full size, and the next trees build on it. At 0.1 only a tenth goes in, and the next tree sees nearly the same leftovers again. What is real keeps coming back and adds up. What is accident differs from tree to tree. The XGBoost paper calls this [[shrinkage]], and says it "leaves space for future trees to improve the model".

The price is time: more trees to train, and more to walk through for every prediction. That is why rate and number of trees are chosen together.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a longer call than any before.** In the training calls the output goes up to 1,000 tokens. Then a user asks for a report of 4,000. By the planted rule, with cached input at 9:00, it takes 41 seconds.

<predict-q id="b2-p" kind="choice">

What does the boosted model say, for an output of 4,000 tokens?

- About 41 seconds
- Something far too large
- <span data-correct>The same as for 1,000 tokens</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · beyond the data" uses="stage_lab" needs="s1-round,s2-boost,s3-predict">
<script type="text/x-python" data-part="starter">
model = boost(ROWS, SECONDS, 272, 0.1, 2)
for output in (5, 10, 20, 40):
    row = (output, 0, 9, 1)                     # nothing attached, 9:00, cached
    print(f"{output * 100:>5} output tokens: planted {1 + output:>3} s, boosting {predict(model, row):5.1f} s")
</script>
</py-cell>

<div slot="why">

**11.4 seconds, for 1,000, 2,000 and 4,000 tokens.** Every question compares with a cut inside the training range. Beyond the last cut all calls answer every question alike, land in the same leaves, and get the same sum. More trees do not help.

It gives no warning. A straight line would say 47.4 here, which is off but goes in the right direction. If a quantity can grow, predict something that does not: seconds *per output token* instead of seconds. Or let a line take the trend and boost what it leaves over. And log when an input is outside the range seen in training.

</div>
</break-it>

## In real models

- **Competitions.** The XGBoost paper counts 29 winning solutions published on Kaggle's blog in 2015. 17 used XGBoost, 8 of them nothing else. Deep networks came second, with 11.
- **Tables, tested fairly.** In 2022 Grinsztajn and colleagues compared tree models and neural networks on 45 table datasets, with a large search for good settings on both sides. They found that trees "remain state-of-the-art on medium-sized data", about 10,000 rows. That was one benchmark in 2022, and new network designs keep appearing. So measure on your table, and include boosting in the test.
- **Around a language model.** Good jobs for it: how long a call will take, whether to escalate, whether a login is fraud, which of 200 candidates to show. Many columns, a label, milliseconds to answer. Not for it: text, images, sound. There the columns are not meaningful one by one.
- **When it was outgrown.** Read the problem below first and decide what you would do.

<wild-card id="uber-deepeta" ask></wild-card>

<right-now checked="2026-12-26">

**Defaults of two libraries.** <claim-tag kind="documented"></claim-tag>

| What you built | XGBoost, stable docs | scikit-learn 1.10, `HistGradientBoosting…` |
|---|---|---|
| `rate` | `eta` = 0.3 | `learning_rate` = 0.1 |
| `rounds` | you choose | `max_iter` = 100 |
| `depth` | `max_depth` = 6 | `max_leaf_nodes` = 31, no depth limit |
| smallest leaf (ours: 5) | `min_child_weight` = 1 | `min_samples_leaf` = 20 |
| penalty on leaves (Go deeper) | `lambda` = 1 | `l2_regularization` = 0 |
| stopping early | you switch it on | on by itself above 10,000 rows |

We read the pages and ran neither library. Sources: [XGBoost parameters](https://xgboost.readthedocs.io/en/stable/parameter.html) · [HistGradientBoostingClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.HistGradientBoostingClassifier.html)

</right-now>

**What to do with this as an engineer**

1. Fix a small rate, such as 0.1, and let a kept-aside set choose the number of trees.
2. Compare with an average and a line first. If boosting is not clearly better, ship the simpler one.
3. Log inputs outside the training range. The model will not complain.

## Go deeper

### Five models, one table

The lesson's script trains five models on the same 300 calls. Typical miss on 1,000 new calls, in seconds:

| Model | Miss |
|---|---|
| The average | 4.51 |
| A straight line on the four columns | 2.23 |
| One tree, 6 deep (chosen on kept-aside calls) | 1.95 |
| A forest of 100 deep trees | 1.58 |
| Boosting, 272 trees of depth 2 | 1.33 |
| *A line with three hand-made columns* | *1.01* |
| *The planted rule* | *0.99* |

The line fails because it cannot say "unless cached" or "in the afternoon". Boosting finds both without being told. But look at the last line but one. Give the line the three right products, such as `output * is_afternoon`, and it beats everything. We could do that because we planted the rule. If you know how your system works, a good column is worth more than a better model. Boosting is for when you do not know.

This is one made-up table. It shows how the models differ, not which one wins on yours.

### Why trees suit tables

Three reasons, each of which you can check here:

- **Columns mean something one by one.** A tree asks about one column at a time. Grinsztajn and colleagues tested this by *rotating* the data: every new column is a mixture of all old ones, and no information is lost. In their test such rotations "reverse the performance order", and the networks came out ahead. We did it to our table. Boosting went from 1.33 to 2.04. The line stayed at 2.23 exactly, since a mixture of columns is nothing new to it.
- **Useless columns are mostly ignored.** A column that never gives a good cut is never asked about. They found that plain networks suffer more from such columns than trees do. We added 20 columns of random numbers: boosting went from 1.33 to 1.58, the line from 2.23 to 2.31. So it is not free with 300 rows, but it did not break.
- **Sharp borders are cheap.** 14:00 is one cut. A smooth model has to bend hard to copy it.

We trained no neural network on this table, so the page shows nothing about how one would do.

### Depth is how many columns may work together

A tree of depth 1 asks one question, so the whole model is a sum of one-column effects. "Attached matters *unless* cached" needs two questions in one tree. With 300 trees the miss is 1.75 at depth 1, 1.34 at depth 2 and 1.36 at depth 3. The planted rule only combines pairs, so depth 3 has nothing more to find.

### Exercise: yes or no

For yes/no labels, the sum of the trees is a *score*, and the [sigmoid](#/l/1-neural-networks/logistic-regression) makes it a probability. The slope of cross-entropy with respect to the score is `p − label`. So the step against it, and the list for the next tree, is `label − p`. Use the calls of the previous lesson, where a call is hard when it is long and has much attached.

<py-cell id="d1-yesno" title="Exercise · boost a probability" uses="stage_lab,branch_lab">
<script type="text/x-python" data-part="starter">
import math

def sigmoid(score):
    return 1 / (1 + math.exp(-score))

def boost_yes_no(rows, labels, rounds, rate, depth):
    share = sum(labels) / len(labels)
    start = ____                                            # the score whose sigmoid is `share`
    scores, trees = [start] * len(rows), []
    for _ in range(rounds):
        left_over = ____
        tree = grow_numbers(rows, left_over, depth)
        trees.append(tree)
        scores = [s + rate * answer(tree, row) for s, row in zip(scores, rows)]
    return start, rate, trees

for rounds in (0, 10, 50, 150):
    start, rate, trees = boost_yes_no(CALLS, REJECTED, rounds, 0.5, 2)
    ps = [sigmoid(start + rate * sum(answer(t, row) for t in trees)) for row in NEW_CALLS]
    right = sum((p >= 0.5) == bool(y) for p, y in zip(ps, NEW_REJECTED)) / len(ps)
    loss = -sum(math.log(max(p if y else 1 - p, 1e-9)) for p, y in zip(ps, NEW_REJECTED)) / len(ps)
    print(f"{rounds:>4} trees: right {right:.1%}, loss {loss:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def sigmoid(score):
    return 1 / (1 + math.exp(-score))

def boost_yes_no(rows, labels, rounds, rate, depth):
    share = sum(labels) / len(labels)
    start = math.log(share / (1 - share))                   # the score whose sigmoid is `share`
    scores, trees = [start] * len(rows), []
    for _ in range(rounds):
        left_over = [y - sigmoid(s) for y, s in zip(labels, scores)]
        tree = grow_numbers(rows, left_over, depth)
        trees.append(tree)
        scores = [s + rate * answer(tree, row) for s, row in zip(scores, rows)]
    return start, rate, trees

for rounds in (0, 10, 50, 150):
    start, rate, trees = boost_yes_no(CALLS, REJECTED, rounds, 0.5, 2)
    ps = [sigmoid(start + rate * sum(answer(t, row) for t in trees)) for row in NEW_CALLS]
    right = sum((p >= 0.5) == bool(y) for p, y in zip(ps, NEW_REJECTED)) / len(ps)
    loss = -sum(math.log(max(p if y else 1 - p, 1e-9)) for p, y in zip(ps, NEW_REJECTED)) / len(ps)
    print(f"{rounds:>4} trees: right {right:.1%}, loss {loss:.3f}")
</script>
<script type="text/x-python" data-part="check">
_x, _y = [(i,) for i in range(20)], [0] * 15 + [1] * 5
_s, _r, _t = boost_yes_no(_x, _y, 1, 0.5, 1)
assert abs(_s - 0.25) > 1e-9, "You started with the share itself. The model adds up scores: start with log(share / (1 - share))."
assert abs(_s - math.log(1 / 3)) < 1e-9, f"With 5 of 20 the starting score is log(0.25 / 0.75) = -1.099. Yours is {_s:.3f}."
_v = answer(_t[0], (19,))
assert abs(_v - 0.75) < 1e-9, f"The five calls with label 1 have p = 0.25 at the start, so their leaf says 1 - 0.25 = 0.75. Yours says {_v:.3f}. Turn the score into a probability first, then label minus probability."
</script>
<div data-hint>The sigmoid backwards is <code>math.log(share / (1 - share))</code>.</div>
<div data-hint><code>y - sigmoid(s)</code> for each label and score.</div>
</py-cell>

90.0% right after 10 trees, as good as the planted rule. But the *loss* still improves, from 0.382 to 0.339 at 50 trees, and then rises to 0.356 at 150. If you use the probability, choose the number of trees by the loss, not by the share of right answers.

### Exercise: XGBoost's leaf

XGBoost uses two numbers per row: the slope `g` of the loss and its curvature `h` (how fast the slope itself changes). For the ½ × squared miss, `g` is guess − truth, and `h` is 1. In a leaf with totals `G` and `H`, the best value and the worth of a split are:

$$w^* = -\frac{G}{H+\lambda}, \qquad \text{gain} = \tfrac12\left[\frac{G_L^2}{H_L+\lambda} + \frac{G_R^2}{H_R+\lambda} - \frac{(G_L+G_R)^2}{H_L+H_R+\lambda}\right] - \gamma$$

`λ` (lambda) is a penalty on large leaf values, `γ` (gamma) a fixed price for each split. L and R are the two sides.

<py-cell id="d2-leaf" title="Exercise · a careful leaf">
<script type="text/x-python" data-part="starter">
def leaf_value(left_over, lam):
    """The value for a leaf, from the leftovers (truth - guess) of its calls. Squared miss: h = 1 per call."""
    G = -sum(left_over)
    H = len(left_over)
    return ____

def split_gain(left, right, lam, gamma):
    def worth(calls):
        return sum(calls) ** 2 / (len(calls) + lam)
    return ____

print("three calls, +6 +4 +5:  lambda 0:", leaf_value([6, 4, 5], 0), "  lambda 1:", leaf_value([6, 4, 5], 1))
print("one call,    +6:        lambda 0:", leaf_value([6], 0), "  lambda 1:", leaf_value([6], 1))
print("split off [-3, -3, -3]: gain", round(split_gain([6, 4, 5], [-3, -3, -3], 1, 0), 2))
print("split [6] from [4, 5]:  gain", round(split_gain([6], [4, 5], 1, 0), 2))
</script>
<script type="text/x-python" data-part="solution">
def leaf_value(left_over, lam):
    """The value for a leaf, from the leftovers (truth - guess) of its calls. Squared miss: h = 1 per call."""
    G = -sum(left_over)
    H = len(left_over)
    return -G / (H + lam)

def split_gain(left, right, lam, gamma):
    def worth(calls):
        return sum(calls) ** 2 / (len(calls) + lam)
    return 0.5 * (worth(left) + worth(right) - worth(left + right)) - gamma

print("three calls, +6 +4 +5:  lambda 0:", leaf_value([6, 4, 5], 0), "  lambda 1:", leaf_value([6, 4, 5], 1))
print("one call,    +6:        lambda 0:", leaf_value([6], 0), "  lambda 1:", leaf_value([6], 1))
print("split off [-3, -3, -3]: gain", round(split_gain([6, 4, 5], [-3, -3, -3], 1, 0), 2))
print("split [6] from [4, 5]:  gain", round(split_gain([6], [4, 5], 1, 0), 2))
</script>
<script type="text/x-python" data-part="check">
assert leaf_value([6, 4, 5], 0) != -5, "The sign is turned round. The value is minus G over (H + lambda), and G is already negative here."
assert leaf_value([6, 4, 5], 0) == 5, f"With lambda 0 the leaf is the plain average, 5. Yours is {leaf_value([6, 4, 5], 0)}."
assert leaf_value([6], 1) == 3, f"One call with +6 and lambda 1: 6 / (1 + 1) = 3. Yours is {leaf_value([6], 1)}. Add lambda to H."
_g = split_gain([6, 4, 5], [-3, -3, -3], 1, 0)
assert abs(_g - 71.3571) > 0.001, "Nearly: the formula has a factor of one half in front of the bracket."
assert abs(_g - 35.6786) < 0.001, f"15² / 4 + 9² / 4 - 6² / 7 = 71.36, and half of that is 35.68. Yours is {_g:.2f}. Take away the worth of both sides together."
assert abs(split_gain([6, 4, 5], [-3, -3, -3], 1, 5) - 30.6786) < 0.001, "Gamma is subtracted at the end, once."
</script>
<div data-hint><code>-G / (H + lam)</code></div>
<div data-hint>Half of <code>worth(left) + worth(right) - worth(left + right)</code>, then minus <code>gamma</code>.</div>
</py-cell>

With `λ = 0` a leaf is the plain average. With `λ = 1` a leaf of three calls shrinks from 5 to 3.75, and a leaf with one call from 6 to 3. The less evidence, the stronger the pull to zero. That is useful because a leaf with few calls may rest mostly on their luck, and the pull guards against overfitting it. It is the same idea as the penalty on [logistic regression's weights](#/l/1-neural-networks/logistic-regression), and it even makes the split of `[6]` from `[4, 5]` cost more than it earns: its gain is negative.

`h` earns its place with other losses. For yes/no labels it is `p * (1 − p)`, so calls that are already decided count for little.

### What makes the libraries fast

- **Bins.** Instead of testing every value, group each column into at most 255 bins and test only the borders. scikit-learn says that this version can be "orders of magnitude faster" above tens of thousands of rows. For small data it warns that the bins may be too rough.
- **Missing values.** At each split, XGBoost tries sending the rows without a value left and right, and keeps the better side as the "default direction". So "missing" itself can carry information.
- **Random rows and columns.** Growing each tree on a random part of the columns makes the trees differ. The paper reports, from its users, that this prevents overfitting even better than sampling rows, and it is faster.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Miss on training rows keeps falling, new rows get worse | Too many rounds or too high a rate | Plot both curves by number of trees |
| Guesses capped at a certain value | Inputs beyond the training range | Predict with one column doubled |
| Splendid offline, poor live | A leak: a column known only after the call ended | List when each column is known |
| Guesses drift further away with each round | The sign: guess − truth was fitted | The first round must lower the training miss |
| Predictions much too large | The rate was used in training but not in prediction | Compare `predict` with the last training guesses |
| Early stopping score better than the real one | The number of trees was chosen on the test set | Keep three sets apart |

### In production

- **Speed.** One prediction walks down every tree: 272 trees with two questions each are 544 comparisons. That is little work, and it needs no GPU.
- **Limits you can promise.** Both libraries take monotone constraints: "more output tokens never lowers the estimate". It is a guard against silly answers that a user would notice.
- **Retraining.** A new provider or a new model changes how long calls take, and trees do not adjust. Watch the typical miss per week, and retrain on recent calls.
- **A range is better than a number.** "8 to 14 seconds" is more honest than "11". Boosting can predict a high and a low percentile by using another loss.

### Harder exercises

1. Stop early for real: end `boost` when the kept-aside miss has not improved for 30 rounds. In our script this stops after 257 rounds and picks 227 trees, with the same 1.33 on new calls.
2. Boost the leftovers of a straight line on the output tokens. What does the model now say for 4,000 tokens?
3. Fit the trees to the *sign* of the leftover (+1 or −1) instead of the leftover. Which loss is that, and what does it do when one call in fifty hangs for 60 seconds?

### Interview questions

**Bagging or boosting: what does each repair?**
Bagging, as in a forest, averages big trees that each overfit, so their accidents cancel. Boosting adds small trees that each underfit, so what they miss gets repaired step by step. A forest can hardly be ruined by more trees. Boosting can.

**Where is the gradient in gradient boosting?**
Each tree is fitted to minus the slope of the loss with respect to the current guesses. For half the squared miss that is truth − guess. For cross-entropy it is label − probability. It is gradient descent on the guesses, with a tree as the step.

**You halve the learning rate. What else do you change?**
Allow about twice as many trees, and let the kept-aside set choose. Expect a slightly better or equal result for more training time and slower predictions.

**When would you not use it?**
When the input is text, images or sound. When you must continue a trend beyond the data. When a line is as good and people need to read the weights. And when the data and the model outgrow what tree training can handle, as in the case above.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What is each new tree in gradient boosting fitted to, and how does it enter the model?

<div slot="answer">

To what is left over: truth minus the current guess, or in general minus the slope of the loss. Its answer is multiplied by the learning rate and added to the guess.

</div>
</recall-q>
<recall-q id="r2">

Why is a rate of 0.1 with many trees usually better than a rate of 1 with few?

<div slot="answer">

Every split is partly accident. At a small rate little of it goes in, and later trees see nearly the same leftovers again, so what is real adds up and accidents do not. In the lesson: 1.35 against 1.66 on new calls after 200 trees.

</div>
</recall-q>
<recall-q id="r3">

Name one reason why boosting suits tables, and one situation in which it fails without a warning.

<div slot="answer">

It asks about one meaningful column at a time, finds combinations and sharp borders by itself, and mostly ignores useless columns. It fails beyond the training range: 1,000 and 4,000 output tokens got the same 11.4 seconds.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="xgboost-paper,grinsztajn-trees-tabular,sklearn-ensembles,xgboost-parameters,elements-of-statistical-learning"></res-list>
