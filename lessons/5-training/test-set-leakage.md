---
id: 5-training/test-set-leakage
title: Dataset engineering 4: do not leak the test set
build: An audit that finds test rows with a copy in training, a score taken apart, a split by group, and a number for how much the leak inflated the result.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["training-vs-inference", "python-comprehensions"]
widget: test-set-leakage
sources:
  - Lewis et al., Question and Answer Test-Train Overlap in Open-Domain Question Answering Datasets | https://arxiv.org/abs/2008.02637 | 2020-08-06
  - Kapoor and Narayanan, Leakage and the Reproducibility Crisis in ML-based Science | https://arxiv.org/abs/2207.07048 | 2022
  - Elangovan et al., Memorization vs. Generalization, Quantifying Data Leakage in NLP Performance Evaluation (abstract) | https://arxiv.org/abs/2102.01818 | 2021-02-03
  - scikit-learn, Common pitfalls and recommended practices | https://scikit-learn.org/stable/common_pitfalls.html | opened 2026-12-26
  - scikit-learn, Cross-validation, grouped data | https://scikit-learn.org/stable/modules/cross_validation.html | opened 2026-12-26
---

Your model gets 98% on the test set. You ship it, and it does no better than a line of code that always gives the same answer. No bug, no crash. The test set was drawn at random, exactly as the textbook says. This lesson builds that disaster, finds the cause, and puts a number on it.

### What runs on this page

- **The rows are made up**: 100 rows for Loopwheel, a bike hire company that does not exist, and 300 copies made by code, from the [lesson on duplicates](#/l/5-training/dedupe-clean-filter). So the page knows which rows are copies. Your data has no such answer key.
- **Two small models are really trained here.** Neither is a neural network. One looks up the most similar row, the other counts words. Every score is computed on this page.
- **No language model is trained.** Results about real ones are quoted from papers.

## Predict

Of the 400 rows, 168 have a fault, for example an old price. A model should learn to spot them. We shuffle the rows, keep 80 for the test and train on 320. The model is a *copycat*: for a new row it finds the most similar training row and repeats its label.

<predict-q id="p-score" kind="choice">

It gets 79 of 80 right. What do you expect on rows from riders it has never seen?

- About 98%, the test rows were not in training
- About 90%
- <span data-correct>Below 75%, close to always saying "no fault"</span>

<div slot="reveal">

**Close to always saying "no fault".** With one row for each original text, the copycat gets 68% on average over 100 splits, and the constant answer gets 64%.

The 80 test rows were not in training. But 65 of them had a *copy* there, with a greeting or a missing word. The model did not judge those rows. It looked them up.

</div>
</predict-q>

## Play

Each mark is one test row. Filled means: a close copy is in training. Square means: the copycat was wrong.

1. Look at the first split. Where are the wrong answers, among the filled marks or the empty ones? Press **Next with a copy** a few times and compare the two texts.
2. Choose **Exact copies removed, then rows at random**. Is the problem gone?
3. Choose **Whole originals, with all their copies** and draw a few splits. Compare the score with the last line, "always saying no fault".

<split-audit id="sa"></split-audit>

The player follows the test row you see above. It stops once and lets you predict.

<flow-player flow="test-row-meets-its-copy" input-from="#sa" title="What the copycat does with one test row"></flow-player>

## The idea

**A test measures new rows only if the test rows are new. Find test rows that have a relative in training. Split so that relatives stay on one side. Then compare the two scores: the difference is what the leak was worth.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 240" role="img" aria-label="Training holds: a ride costs 3 euros. Test holds: Hi! a ride costs 3 euros. The random split puts them on two sides, which is a mistake. A note says: looked up, not judged.">
  <text x="14" y="32" font-size="17" class="soft">training</text>
  <text x="14" y="60" font-size="19">Three gears, no motor.</text>
  <text x="14" y="104" font-size="17" class="soft">test</text>
  <text x="14" y="132" font-size="19">Hi! Three gears, no motor.</text>
  <path class="ink no" d="M10 127 L236 122"/>
  <text x="14" y="184" font-size="19">looked up, not judged</text>
  <path class="ink hl" d="M12 192 Q100 199 194 191"/>
  <text x="14" y="222" font-size="16" class="soft">100% right, and it means nothing</text>
</svg>
</figure>

This is [[data leakage|data-leakage]]. [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits) showed why you keep rows apart. The new part here: **you did, and it leaked anyway.** A shuffle treats every row as independent. Your rows are not. They come from the same customer, the same template, the same page, exported twice.

You know the pattern from software. A test that reads its expected value from the cache the code has just written will pass for ever. The comparison ends at the size: a cached test is always green, while a leaked test set only moves the score up, and nothing looks wrong.

**Three questions, in this order:**

1. *Is a test row also in training, word for word?* A key finds it. This is the check most people do.
2. *Is something close to it in training?* You need similarity, as in the last lessons: pieces of three words, and the [[Jaccard index|jaccard-index]] (pieces in both, divided by pieces in either).
3. *Does it have a relative that looks different?* The same customer, the same ticket, another question with the same answer. Only knowledge of your data finds that.

<predict-q id="p-half" kind="number" answer="98" accept="98|98%|0.98" tolerance="0">

A test set has 100 rows. 90 have a copy in training, and the model gets all 90 right by looking them up. On the 10 new rows it gets 8 right. What score does the report show, in percent?

<div slot="reveal">

**98%.** (90 + 8) ÷ 100. The report shows a number about copies. The skill you care about rests on ten rows, and nobody mentions it.

</div>
</predict-q>

**The cure is to split groups, not rows.** Put relatives into one group, deal out the groups, and only then collect their rows.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Wrong order: shuffle rows, split. Right order: find groups, deal out groups, collect their rows.">
  <text x="12" y="34" font-size="19">shuffle rows → split</text>
  <path class="ink no" d="M8 29 L196 24"/>
  <text x="222" y="34" font-size="16" class="soft">relatives on both sides</text>
  <text x="12" y="84" font-size="19">find groups → deal out groups → collect rows</text>
  <path class="ink hl" d="M10 93 Q180 101 384 92"/>
  <text x="12" y="128" font-size="16" class="soft">then audit the result. it should say 0</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `POOL`, the 400 rows. Each has `id`, `ask`, `reply` and `bad`, the label (True for a fault). It also has `origin`, the answer key. Your code must not use `origin`.

`split_rows(rows, seed)` gives a random `(train, test)`, and `copycat(train, test)` gives a list with True for each right answer.

### Step 1: audit a split

<py-cell id="s1-audit" title="Step 1 · which test rows have a copy in training?" uses="hundred_rows,copy_pool,split_audit">
<script type="text/x-python" data-part="setup">
POOL = [{**row, "bad": bool(TAGS[row["origin"]])} for row in make_pool(ROWS)]
</script>
<script type="text/x-python" data-part="starter">
def leaks(train, test, limit=0.5):
    """For each test row: True if some training row shares at least `limit` of its pieces."""
    known = [pieces(full(row)) for row in train]
    out = []
    for row in test:
        mine = pieces(full(row))
        out.append(____)                                  # is ANY known row close enough?
    return out

train, test = split_rows(POOL, seed=0)
keys = {normal(full(row)) for row in train}
flags = leaks(train, test)
print("test rows:                      ", len(test))
print("same words as a training row:   ", sum(normal(full(row)) in keys for row in test))
print("close to a training row:        ", sum(flags))
print("copycat right:                  ", sum(copycat(train, test)))
</script>
<script type="text/x-python" data-part="solution">
def leaks(train, test, limit=0.5):
    """For each test row: True if some training row shares at least `limit` of its pieces."""
    known = [pieces(full(row)) for row in train]
    out = []
    for row in test:
        mine = pieces(full(row))
        out.append(any(jaccard(mine, other) >= limit for other in known))
    return out

train, test = split_rows(POOL, seed=0)
keys = {normal(full(row)) for row in train}
flags = leaks(train, test)
print("test rows:                      ", len(test))
print("same words as a training row:   ", sum(normal(full(row)) in keys for row in test))
print("close to a training row:        ", sum(flags))
print("copycat right:                  ", sum(copycat(train, test)))
</script>
<script type="text/x-python" data-part="check">
def _r(text):
    return {"ask": "Gears?", "reply": text}
_tr = [_r("Yes, the bike has three gears and no motor."), _r("Call us between seven and ten.")]
_f = leaks(_tr, [_r("Hi! Yes, the bike has three gears and no motor."), _r("Baskets are at the front of the bike.")])
assert _f == [True, False], f"The first test row is a copy with a greeting, the second is new: [True, False]. Yours: {_f}. Compare with jaccard(mine, other) and ask whether any value reaches the limit."
assert leaks(_tr, [_r("Yes, the bike has three gears and no motor.")], limit=1.0) == [True], "An equal text has a Jaccard index of 1. At least the limit means >=, not >."
assert sum(leaks(train, test)) == 65, f"65 of the 80 test rows have a close copy. Yours: {sum(leaks(train, test))}."
</script>
<div data-hint><code>any(... for other in known)</code> stops at the first hit.</div>
<div data-hint><code>any(jaccard(mine, other) >= limit for other in known)</code></div>
</py-cell>

The key finds 40 leaked rows, the comparison finds 65. The 25 in between have a greeting, a missing word or a signature. An audit with keys only would have reported half of the test as clean, when 15 rows are.

### Step 2: take the score apart

One total for two kinds of rows hides both. Compute the score for each pile. We take ten splits, because one split has only a handful of new rows.

<py-cell id="s2-apart" title="Step 2 · looked up, or judged?" uses="hundred_rows,copy_pool,split_audit" needs="s1-audit">
<script type="text/x-python" data-part="starter">
def apart(right, flags):
    """(right answers on leaked rows, right answers on the others), as two lists."""
    return [ok for ok, flag in zip(right, flags) if flag], ____

leaked, fresh, plain = [], [], []
for seed in range(10):
    train, test = split_rows(POOL, seed)
    flags = leaks(train, test)
    a, b = apart(copycat(train, test), flags)
    leaked += a
    fresh += b
    plain += apart(always_good(train, test), flags)[1]

print(f"with a copy in training: {sum(leaked)} of {len(leaked)} right, {mean(leaked):.0%}")
print(f"without a copy:          {sum(fresh)} of {len(fresh)} right, {mean(fresh):.0%}")
print(f"the same rows, always saying 'no fault':  {mean(plain):.0%}")
print(f"what the report shows:   {mean(leaked + fresh):.1%}")
</script>
<script type="text/x-python" data-part="solution">
def apart(right, flags):
    """(right answers on leaked rows, right answers on the others), as two lists."""
    return [ok for ok, flag in zip(right, flags) if flag], [ok for ok, flag in zip(right, flags) if not flag]

leaked, fresh, plain = [], [], []
for seed in range(10):
    train, test = split_rows(POOL, seed)
    flags = leaks(train, test)
    a, b = apart(copycat(train, test), flags)
    leaked += a
    fresh += b
    plain += apart(always_good(train, test), flags)[1]

print(f"with a copy in training: {sum(leaked)} of {len(leaked)} right, {mean(leaked):.0%}")
print(f"without a copy:          {sum(fresh)} of {len(fresh)} right, {mean(fresh):.0%}")
print(f"the same rows, always saying 'no fault':  {mean(plain):.0%}")
print(f"what the report shows:   {mean(leaked + fresh):.1%}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = apart([True, False, True, False], [True, True, False, False])
assert _a == [True, False] and _b == [True, False], f"Rows 1 and 2 are leaked, rows 3 and 4 are not. Yours: {_a} and {_b}."
_a, _b = apart([True, True, False], [True, False, False])
assert _b == [True, False], f"The second list holds the answers where the flag is False, right ones and wrong ones. Yours: {_b}. Keep `ok`, and test `not flag`."
assert (len(leaked), len(fresh)) == (717, 83), f"Ten tests of 80 rows: 717 leaked, 83 fresh. Yours: {len(leaked)} and {len(fresh)}."
</script>
<div data-hint>The same list again, with the opposite test.</div>
<div data-hint><code>[ok for ok, flag in zip(right, flags) if not flag]</code></div>
</py-cell>

717 of 717 with a copy, 70 of 83 without. The report of 98.4% is nine parts memory.

Do not take the 84% as the honest score. These 83 rows are what a random split happened to leave without a relative, so mostly texts that were never copied. They are an odd selection, and a constant answer already gets 69% on them. For an honest number, split again.

### Step 3: split by group

Rows that are close, directly or through others, form a group. `group` is given: a dictionary from the id of a row to the number of its group, built with the buckets of the [last lesson but one](#/l/5-training/dedupe-clean-filter). Deal out the *groups*.

<py-cell id="s3-groups" title="Step 3 · relatives stay together" uses="hundred_rows,copy_pool,split_audit" needs="s1-audit">
<script type="text/x-python" data-part="setup">
def group_of(rows):
    sets = [pieces(full(row)) for row in rows]
    near = {(i, j) for i, j in bucket_pairs([signature(s) for s in sets]) if jaccard(sets[i], sets[j]) >= 0.5}
    return {rows[i]["id"]: number for number, members in enumerate(groups(len(rows), near)) for i in members}
</script>
<script type="text/x-python" data-part="starter">
group = group_of(POOL)

def split_groups(rows, group, seed, share=0.2):
    names = shuffled(____, seed)                          # every group number once, sorted
    for_test = set(names[:round(len(names) * share)])
    train = [row for row in rows if ____]
    test = [row for row in rows if ____]
    return train, test

train, test = split_groups(POOL, group, seed=0)
print("groups:                 ", len(set(group.values())))
print("training rows, test rows:", len(train), len(test))
print("close to a training row:", sum(leaks(train, test)))
print(f"copycat:                 {mean(copycat(train, test)):.0%}")
</script>
<script type="text/x-python" data-part="solution">
group = group_of(POOL)

def split_groups(rows, group, seed, share=0.2):
    names = shuffled(sorted(set(group.values())), seed)
    for_test = set(names[:round(len(names) * share)])
    train = [row for row in rows if group[row["id"]] not in for_test]
    test = [row for row in rows if group[row["id"]] in for_test]
    return train, test

train, test = split_groups(POOL, group, seed=0)
print("groups:                 ", len(set(group.values())))
print("training rows, test rows:", len(train), len(test))
print("close to a training row:", sum(leaks(train, test)))
print(f"copycat:                 {mean(copycat(train, test)):.0%}")
</script>
<script type="text/x-python" data-part="check">
_rows = [{"id": n} for n in "abcdefghij"]
_g = dict(zip("abcdefghij", [1, 1, 1, 2, 2, 3, 3, 4, 5, 5]))
for _seed in range(5):
    _tr, _te = split_groups(_rows, _g, _seed)
    _both = {_g[r["id"]] for r in _tr} & {_g[r["id"]] for r in _te}
    assert not _both, f"Group {_both} is on both sides. Decide by group[row['id']], not by the row's id."
    assert len(_tr) + len(_te) == 10, f"Every row must be on exactly one side. Yours: {len(_tr)} and {len(_te)}."
    assert len({_g[r["id"]] for r in _te}) == 1, f"A fifth of 5 groups is 1 group in the test. Yours: {len({_g[r['id']] for r in _te})}. Each group number should be in the list once: sorted(set(group.values()))."
assert (len(train), len(test)) == (299, 101), f"Expected 299 and 101 rows. Yours: {len(train)} and {len(test)}. Sort the group numbers before you shuffle, so that the seed decides alone."
</script>
<div data-hint><code>sorted(set(group.values()))</code> gives each group once.</div>
<div data-hint><code>group[row["id"]] in for_test</code>, and <code>not in</code> for training.</div>
</py-cell>

The audit from Step 1 now says 0. The test has 101 rows and not 80, because we took a fifth of the groups, and groups differ in size.

### Step 4: what was the leak worth?

<py-cell id="s4-worth" title="Step 4 · the inflation" uses="hundred_rows,copy_pool,split_audit" needs="s1-audit,s3-groups">
<script type="text/x-python" data-part="starter">
def scores(model, split, seeds=range(10)):
    """The score of `model` on each of ten splits. split(seed) gives (train, test)."""
    return [____ for seed in seeds]

by_row = lambda seed: split_rows(POOL, seed)
by_group = lambda seed: split_groups(POOL, group, seed)

leaky, honest, constant = scores(copycat, by_row), scores(copycat, by_group), scores(always_good, by_group)
for name, s in (("copycat, split by row", leaky), ("copycat, split by group", honest), ("always 'no fault', by group", constant)):
    print(f"{name:28} mean {mean(s):.0%}   from {min(s):.0%} to {max(s):.0%}")
print(f"\nthe leak was worth {100 * (mean(leaky) - mean(honest)):.0f} points")
</script>
<script type="text/x-python" data-part="solution">
def scores(model, split, seeds=range(10)):
    """The score of `model` on each of ten splits. split(seed) gives (train, test)."""
    return [mean(model(*split(seed))) for seed in seeds]

by_row = lambda seed: split_rows(POOL, seed)
by_group = lambda seed: split_groups(POOL, group, seed)

leaky, honest, constant = scores(copycat, by_row), scores(copycat, by_group), scores(always_good, by_group)
for name, s in (("copycat, split by row", leaky), ("copycat, split by group", honest), ("always 'no fault', by group", constant)):
    print(f"{name:28} mean {mean(s):.0%}   from {min(s):.0%} to {max(s):.0%}")
print(f"\nthe leak was worth {100 * (mean(leaky) - mean(honest)):.0f} points")
</script>
<script type="text/x-python" data-part="check">
_s = scores(lambda train, test: [True] * test + [False] * train, lambda seed: (1, seed), seeds=[1, 3])
assert _s == [0.5, 0.75], f"One score for each seed, the share of right answers. Expected [0.5, 0.75], yours: {_s}. mean(model(*split(seed)))"
assert abs(mean(scores(copycat, by_row)) - 0.984) < 0.001, "By row, the copycat averages 98.4%. Do you pass (train, test) in that order?"
</script>
<div data-hint><code>split(seed)</code> gives a pair. <code>model(*split(seed))</code> passes it as two arguments.</div>
<div data-hint><code>mean(model(*split(seed)))</code></div>
</py-cell>

98% against 56%: the leak was worth **42 points**. And always saying "no fault" gets 54% on the same tests. The honest result is: this model has learned next to nothing about faults.

Look at the range too. By row, the score moves between 96% and 100%, by group between 38% and 73%. The leaky number is not only high, it is *steady*, and that makes people trust it.

## Break it

<break-it id="b1">

**Experiment 1: "we removed duplicates first".** A colleague has read about this problem. So exact copies go out before the split, 400 rows become 260, and the check for equal rows on both sides says 0.

<predict-q id="b1-p" kind="choice">

What does the copycat score now, on a random split of these 260 rows?

- About 56%, the leak is closed
- About 75%
- <span data-correct>Still above 90%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a green check" uses="hundred_rows,copy_pool,split_audit" needs="s1-audit">
<script type="text/x-python" data-part="starter">
once = drop_exact(POOL)
train, test = split_rows(once, seed=0)
keys = {normal(full(row)) for row in train}
flags = leaks(train, test)
right = copycat(train, test)

print("rows:", len(once), "  test rows:", len(test))
print("same words on both sides:", sum(normal(full(row)) in keys for row in test))
print("close copies in training:", sum(flags))
print(f"copycat: {mean(right):.0%}")
print("\nthree test rows that the check called clean:")
for row in [row for row, flag in zip(test, flags) if flag][:3]:
    twin = max(train, key=lambda other: jaccard(pieces(full(row)), pieces(full(other))))
    print("  test    ", row["reply"][:70])
    print("  training", twin["reply"][:70], "\n")
</script>
</py-cell>

<div slot="why">

**96%.** The check says 0 and is right: no two rows are equal. But 46 of 52 test rows still have a close copy in training. A missing word or a signature is enough to pass a check for equality.

A green check is worth as much as its question. "No equal rows" is a true statement about keys, and not the statement you need. Audit with similarity, and also ask what your data has besides text: customer, ticket, template, date.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the wrong winner.** A second model, the *counter*, learns which words occur in rows with a fault. On the leaky splits the copycat gets 98% and the counter 96%. The team wants to ship the copycat. Now test both honestly: one row for each original, a random split of those, 100 times.

<predict-q id="b2-p" kind="choice">

Which one wins?

- The copycat, by about as much as before
- The counter, clearly
- <span data-correct>Neither clearly beats always saying "no fault"</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · choose a model" uses="hundred_rows,copy_pool,split_audit" needs="s1-audit">
<script type="text/x-python" data-part="starter">
print("leaky, ten splits")
for model in (copycat, counter, always_good):
    print(f"   {model.__name__:12} {mean(mean(model(*split_rows(POOL, seed))) for seed in range(10)):.0%}")

first = {row["origin"]: row for row in reversed(POOL)}       # the answer key: one row for each original
singles = [first[origin] for origin in sorted(first)]
print("honest, 100 splits of", len(singles), "rows")
for model in (copycat, counter, always_good):
    s = [mean(model(*split_rows(singles, seed))) for seed in range(100)]
    print(f"   {model.__name__:12} {mean(s):.0%}   from {min(s):.0%} to {max(s):.0%}")
</script>
</py-cell>

<div slot="why">

**Neither.** The copycat averages 68%, the counter 64% and the constant answer 64%. Single splits swing from about 40% to 90%, because each test has only 20 rows. From these rows you cannot say which model is better, or whether one is any good.

The leaky test did not only flatter both models. It *ranked* them, with confidence, by the wrong skill: how well they remember. A leak rewards models that memorise. So every choice made with it, the model, its size, when to stop, leans towards memory.

"We cannot tell yet" is a useful result. It says: collect more *different* rows. 300 copies did not help.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 158" role="img" aria-label="Leaky: 98 against 96, a clear winner. That is crossed out. Honest: 68 against 64, and 64 for a constant answer: nobody knows yet.">
  <text x="12" y="34" font-size="19">leaky:  98 against 96</text>
  <path class="ink no" d="M8 29 L204 24"/>
  <text x="222" y="34" font-size="16" class="soft">ranked by memory</text>
  <text x="12" y="82" font-size="19">honest: no clear winner</text>
  <path class="ink hl" d="M10 91 Q100 98 204 90"/>
  <text x="222" y="82" font-size="16" class="soft">68, 64, a constant 64</text>
  <text x="12" y="126" font-size="16" class="soft">always print the dumbest possible answer's score next to yours</text>
</svg>
</figure>

## In real models

What we expect to last:

- **Well-known test sets had copies in training.** Lewis and others looked at three popular sets of questions and answers. About 30% of the test questions had a near-copy in the training set, and 60 to 70% of the test answers occurred there. <claim-tag kind="documented"></claim-tag>
- **The score was mostly memory for some models.** On one of the sets (Natural Questions), BART, a neural network that had to answer without looking anything up, got 26.5% right in total: 67.6% of the questions with a near-copy in training, and 0.8% of those where neither question nor answer had been seen. A method that only looks up the nearest training question got 26.7% in total, and 0.0% on the new ones. That is our copycat, and it was level with a neural network. <claim-tag kind="documented"></claim-tag>
- **It happens in many fields.** Kapoor and Narayanan collected surveys from 17 fields of science, with errors that affect 329 papers. In the case they checked in depth, predicting civil war, the papers that claimed complex models beat an old simple one did not hold up once the leaks were repaired. <claim-tag kind="documented"></claim-tag>
- **Libraries offer the cure, and do not choose it for you.** scikit-learn has `GroupKFold`, "which ensures that the same group is not represented in both testing and training sets". You must tell it what a group is. <claim-tag kind="documented"></claim-tag>

A language model adds a second training set that you did not choose: everything it read before you got it. If your test questions are public, they may be in there. That is [[contamination]], and [Why benchmarks saturate and leak](#/l/11-evals/why-benchmarks-break) tests for it. This lesson covers the part you control: your own rows.

## Go deeper

### Five ways in

| The leak | Example | What finds it |
|---|---|---|
| The same row | Exported twice | Equal keys |
| A near-copy | A greeting added | Similarity, Step 1 |
| A relative | Two tickets of one customer | Group by customer. The text alone does not show it |
| The future | Training rows from June, test rows from May | Split by date, as you will use the model |
| Your own eyes | You read the test rows, then wrote a filter or a prompt for them | A second test set that nobody has opened |

The last one has happened in this very series. The filter rules in [lesson 2](#/l/5-training/dedupe-clean-filter) dropped 17 bad rows and no good one, on rows we had read before writing the rules. That result was leaked too, through people. Nothing on disk shows it.

With language models there are more doors. Test rows end up as examples in a prompt. A model is asked for "more rows like these" and is shown the test rows. A bug report with a test question is added to training "so that it gets fixed".

### Which side do you clean?

Step 3 made a new split. Often you cannot: the test set is fixed, last month's scores depend on it. Then keep the test and clean the *training* rows.

<py-cell id="d1-clean" title="Exercise · keep the test, clean the training" uses="hundred_rows,copy_pool,split_audit" needs="s1-audit">
<script type="text/x-python" data-part="starter">
def clean_training(train, test, limit=0.5):
    """The training rows that are not close to any test row."""
    ____

train, test = split_rows(POOL, seed=0)
cleaned = clean_training(train, test)
print("training rows:", len(train), "->", len(cleaned))
print("test rows with a copy in training:", sum(leaks(train, test)), "->", sum(leaks(cleaned, test)))
print(f"copycat: {mean(copycat(train, test)):.0%} -> {mean(copycat(cleaned, test)):.0%}")
print(f"always 'no fault' on this test: {mean(always_good(train, test)):.0%}")
print("different originals left in training:", len({row["origin"] for row in cleaned}))
</script>
<script type="text/x-python" data-part="solution">
def clean_training(train, test, limit=0.5):
    """The training rows that are not close to any test row."""
    return [row for row, flag in zip(train, leaks(test, train, limit)) if not flag]

train, test = split_rows(POOL, seed=0)
cleaned = clean_training(train, test)
print("training rows:", len(train), "->", len(cleaned))
print("test rows with a copy in training:", sum(leaks(train, test)), "->", sum(leaks(cleaned, test)))
print(f"copycat: {mean(copycat(train, test)):.0%} -> {mean(copycat(cleaned, test)):.0%}")
print(f"always 'no fault' on this test: {mean(always_good(train, test)):.0%}")
print("different originals left in training:", len({row["origin"] for row in cleaned}))
</script>
<script type="text/x-python" data-part="check">
def _r(text, i):
    return {"id": i, "ask": "Gears?", "reply": text}
_tr = [_r("Yes, the bike has three gears and no motor.", 1), _r("Call us between seven and ten.", 2)]
_te = [_r("Hi! Yes, the bike has three gears and no motor.", 3), _r("Baskets are at the front of the bike.", 4)]
_c = clean_training(_tr, _te)
assert _c is not None, "Return the list of training rows that stay."
assert [r["id"] for r in _c] == [2], f"Training row 1 is close to a test row and must go, row 2 stays. Yours: {[r['id'] for r in _c]}. leaks(a, b) gives one flag for each row of b, so which list goes second?"
assert len(clean_training(*split_rows(POOL, seed=0))) == 141, "141 training rows should stay."
</script>
<div data-hint><code>leaks(train, test)</code> answers for the test rows. You need an answer for each training row, so turn the two around.</div>
<div data-hint><code>[row for row, flag in zip(train, leaks(test, train, limit)) if not flag]</code></div>
</py-cell>

The test stays the same 80 rows, so old and new scores can be compared, and the copycat falls from 99% to 64%. The price: 320 training rows become 141, with 54 of 100 originals. In a large collection a test set of 80 rows would cost next to nothing. In a small one it takes away what you train on, and a new split by group is better.

Never clean by removing the leaked rows from the *test*. That leaves the 15 rows without relatives, an odd selection, as Step 2 showed.

### Read a score from someone else

A report says 92%. You learn that 80% of the test rows have copies in training. You cannot run anything. What can you say? The total is a mix: with a share *p* of leaked rows, total = p × seen + (1 − p) × fresh. Turn it around: fresh = (total − p × seen) ÷ (1 − p).

A score on few rows is also uncertain. A usual rule of thumb for the range is ± 2 × √(s × (1 − s) ÷ n), for a score s on n rows. [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) does it properly.

<py-cell id="d2-hidden" title="Exercise · the score behind the score" uses="hundred_rows,copy_pool,split_audit">
<script type="text/x-python" data-part="starter">
def hidden(total, p, seen=1.0):
    """The score on fresh rows, if a share p of the test is leaked and scores `seen`."""
    return ____

def give_or_take(score, n):
    return ____

for total, p, n in ((0.92, 0.80, 100), (0.984, 717 / 800, 800), (0.92, 0.10, 100)):
    fresh = hidden(total, p)
    left = round(n * (1 - p))
    print(f"report {total:.1%}, leaked {p:.0%}: fresh rows {fresh:.0%}, give or take {give_or_take(fresh, left):.0%} ({left} rows)")
</script>
<script type="text/x-python" data-part="solution">
def hidden(total, p, seen=1.0):
    """The score on fresh rows, if a share p of the test is leaked and scores `seen`."""
    return (total - p * seen) / (1 - p)

def give_or_take(score, n):
    return 2 * (score * (1 - score) / n) ** 0.5

for total, p, n in ((0.92, 0.80, 100), (0.984, 717 / 800, 800), (0.92, 0.10, 100)):
    fresh = hidden(total, p)
    left = round(n * (1 - p))
    print(f"report {total:.1%}, leaked {p:.0%}: fresh rows {fresh:.0%}, give or take {give_or_take(fresh, left):.0%} ({left} rows)")
</script>
<script type="text/x-python" data-part="check">
assert abs(hidden(0.98, 0.9) - 0.8) < 1e-9, f"The example from The idea: 98% with 90% leaked means 80% on the rest. Yours: {hidden(0.98, 0.9):.3f}."
assert abs(hidden(0.75, 0.5, seen=0.9) - 0.6) < 1e-9, f"0.5 × 0.9 = 0.45 comes from leaked rows. (0.75 − 0.45) ÷ 0.5 = 0.6. Yours: {hidden(0.75, 0.5, seen=0.9):.3f}. Do you use `seen`?"
assert abs(give_or_take(0.5, 100) - 0.1) < 1e-9, f"For 50% on 100 rows: 2 × √(0.25 ÷ 100) = 0.1. Yours: {give_or_take(0.5, 100)}."
</script>
<div data-hint>Take away what the leaked rows gave, <code>p * seen</code>, and divide by the share that is left.</div>
<div data-hint><code>2 * (score * (1 - score) / n) ** 0.5</code></div>
</py-cell>

The 92% may be 60% on new rows, give or take 22 points, since only 20 of 100 rows are new. With a tenth leaked it would be 91%, and nobody would need to worry. So ask for the share first. The formula assumes that you know how leaked rows score. We used 100%, which held for the copycat. A model that remembers less gets fewer of them right, and then the hidden score is higher.

### One fat group

By group, the copycat's score ran from 38% to 73%. One reason is size: an original with 24 copies puts 24 rows into the test at once, all right or all wrong together. A test of 101 rows is then not 101 pieces of evidence. Three ways out:

- Keep one row for each group in the test, as in Experiment 2. Keep the copies out of training as well, or decide on purpose that they should weigh more.
- Average inside each group first, then over the groups.
- Report the number of *groups* next to the number of rows.

### When one group is everything

Rows can be related in several ways: customer A wrote ticket 1 and ticket 2, and ticket 2 has the same text as a ticket of customer B. Join all links, as `groups` does, and you may get one giant group. Then you must choose which relation matters for *your* use. Will the model meet known customers with new questions? Then customers may be on both sides, and questions may not. Say in the report which kind of "new" the test measures.

### Common bugs, and how to find them

| Symptom | Usual cause | What to do |
|---|---|---|
| A simple look-up is as good as your model | The test can be solved by memory | Always run a copycat next to your model. It is a few lines and a good alarm |
| A score above what people reach on the task | A leak, or a label hidden in the input | Audit first, celebrate later |
| Fine offline, poor after launch | Relatives or future rows on both sides | Split by group and by date |
| The audit finds nothing and the score is still odd | You compared raw texts | Compare in normal form, by pieces, and read the closest pairs |
| The score rises a little with each data update | New rows are split at random again each time, so old test rows move into training | Decide the side from the group's name, for example with a hash. [The feedback loop](#/l/12-production/the-feedback-loop) builds it |
| The fixed test is used for every small choice | The team learns the test | A second, sealed set |

### In production

- **Split first, then do everything else.** Filling cells, writing rows, making synthetic rows, choosing filters: all after the split, and only from the training side. scikit-learn's guide gives the same order: "Always split the data into train and test subsets first, particularly before any preprocessing steps." One exception is our Step 3: finding the groups needs all rows, and it uses no labels.
- **Run the audit in CI**, for each new version of the training file, against every test set you own. Fail above a fixed share.
- **Store the test rows apart**, with access for the evaluation job and not for the scripts that collect training data.
- **Print three numbers together**: your model, the copycat, the constant answer.

### Harder exercises

1. Run `leaks` with limits from 0.1 to 0.9 on the first split. Where does the number of flagged rows stop being 65, and which rows cause it?
2. Compute the copycat's score by group with an average inside each group first. How does the range over ten splits change?
3. Split the pool by `source`: train on three sources, test on the fourth. What kind of "new" does this measure?
4. Add an invented customer to each row, with 30 customers. Split by customer. What does the audit for close copies say now?
5. Build a leak on purpose that `leaks` cannot find, and a check that finds it.

### Interview questions

**Your fine-tuned classifier has 98% on the test set. What do you check before you believe it?**
Close copies between training and test, by similarity and not by equality. Then groups such as customers, and dates. I run a nearest-neighbour look-up and a constant answer on the same test. If the look-up is as good as my model, the test measures memory.

**What is wrong with "remove duplicates, then split at random"?**
It removes equal rows only. In our pool the check for equal rows said 0, and 46 of 52 test rows still had a close copy. I group by similarity and by what I know about the source, and split the groups.

**You find a leak, and the test set must stay fixed. What do you do?**
I remove the relatives from training, train again and report old and new scores. I do not remove the leaked rows from the test, since the rest would be an odd selection.

**Does a leak matter if all models are measured on the same leaky test?**
Yes. It rewards memory, so it can change the order. In our test it gave a clear winner where an honest test shows none.

**Is a test safe if none of its rows is in your training file?**
Not yet. Relatives may be in the file, people may have tuned on it, and the base model may have read it before you got it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

No test row was in training, and the copycat still got 98%. How?

<div slot="answer">

About nine in ten test rows had a close copy in training, with a greeting or a missing word. It looked the label up. Splitting by group brought it to 56%, next to 54% for a constant answer.

</div>
</recall-q>
<recall-q id="r2">

Why is "exact copies removed, then a random split" not enough?

<div slot="answer">

A key only finds equal texts. After that step no equal rows were left, but 46 of 52 test rows had a close copy, and the score was 96%. Group the relatives, then split the groups.

</div>
</recall-q>
<recall-q id="r3">

The test set must stay fixed, and you find leaked rows. Which side do you clean?

<div slot="answer">

The training side: remove rows that are close to a test row. The scores stay comparable. Removing the leaked rows from the test leaves an odd selection.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="lewis-test-train-overlap,kapoor-leakage,sklearn-common-pitfalls,sklearn-cross-validation,elangovan-leakage"></res-list>
