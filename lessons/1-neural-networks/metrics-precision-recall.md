---
id: 1-neural-networks/metrics-precision-recall
title: Classical ML 3: precision, recall and the confusion matrix
build: Every common measure of a yes/no classifier from four counts, a threshold chosen from the recall you need, and the ROC and precision-recall curves drawn from your own points.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["python-zip-enumerate", "python-comprehensions", "training-vs-inference"]
widget: metrics-precision-recall
sources:
  - scikit-learn 1.10 user guide, Metrics and scoring | https://scikit-learn.org/stable/modules/model_evaluation.html | opened 2026-12-26
  - scikit-learn 1.10 user guide, Tuning the decision threshold | https://scikit-learn.org/stable/modules/classification_threshold.html | opened 2026-12-26
  - Saito and Rehmsmeier, The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets | https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432 | 2015-03-04
  - Google, Machine Learning Crash Course, accuracy, recall, precision | https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall | opened 2026-12-26
---

"Our fraud model is 94% accurate." It sounds good, and it says almost nothing. Accuracy mixes two mistakes that hurt different people: a fraud that gets through, and an honest customer who is blocked. This lesson takes them apart. All you need is four counts and some divisions, and you will meet the same four counts in search, in alerts, in guardrails and in every eval.

### What runs on this page

- **400 made-up card payments**, 20 of them fraud. Each has a score between 0 and 1, and higher means "looks more like fraud". We drew the scores with a random generator and chose the settings so that the effects can be seen. They say nothing about real fraud systems.
- **Plain Python.** No model is trained here. How a classifier gets to such a score is the subject of [logistic regression](#/l/1-neural-networks/logistic-regression).

## Predict

<predict-q id="p-never" kind="number" answer="95" accept="95" tolerance="0.5">

A classifier looks at 400 payments, and 20 are fraud. It gets 376 of the 400 right: 94%. A colleague replaces it with one line of code that calls every payment honest. How many percent does that line get right?

<div slot="reveal">

**95%.** It is right on all 380 honest payments and wrong on the 20 frauds. It beats the model, and it has never caught anything. When one kind is rare, accuracy mostly measures how rare it is.

</div>
</predict-q>

## Play

Each dot is a fraud, and the bars are honest payments. Everything to the right of the line is flagged. Three things to try:

1. Move the line from 0.50 to 0.61. What gets better, and what gets worse?
2. Try to catch all 20 frauds. How many honest customers do you have to flag for the last three?
3. Set the line back to 0.50 and switch to 3,800 honest payments. Which numbers move, and which stay?

<count-lab id="counts"></count-lab>

The player takes your setting and fills the four boxes. It stops twice to ask you something.

<flow-player flow="one-threshold" input-from="#counts" title="Four boxes, three questions"></flow-player>

## The idea

Two yes/no questions about each payment make four boxes. "Positive" means "flagged", which is rarely good news. The table is the [[confusion matrix|confusion-matrix]].

| | flagged | let through |
|---|---|---|
| **fraud** | true positive (TP) | [[false negative|false-negative]] (FN): missed |
| **honest** | [[false positive|false-positive]] (FP): false alarm | true negative (TN) |

Every measure is one of these boxes divided by some of them. The part to remember is **which group you divide by**:

- **[[Recall|recall-of-a-category]]** = TP / (TP + FN). Of all *frauds*, how many did we catch?
- **[[Precision|precision-of-an-alarm]]** = TP / (TP + FP). Of all *flags*, how many are right?
- **False positive rate** = FP / (FP + TN). Of all *honest* payments, how many did we bother?
- **[[Accuracy|accuracy]]** = (TP + TN) / everything.

Think of a pager. Recall asks: how many incidents did it wake you for? Precision asks: how many times it woke you, was there an incident? You feel bad precision every night. Bad recall you find out from customers. The comparison stops at one point. A pager rule is on or off, while a classifier gives a score, so you can move the line.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="A table of four boxes. Reading along the fraud row gives recall. Reading down the flagged column gives precision.">
  <text x="104" y="30" font-size="16" class="soft">flagged</text><text x="196" y="30" font-size="16" class="soft">let through</text>
  <text x="14" y="70" font-size="17">fraud</text><text x="14" y="122" font-size="17">honest</text>
  <path class="ink" d="M90 42 L286 42 L286 142 L90 142 Z M188 42 L188 142 M90 92 L286 92"/>
  <text x="124" y="74" font-size="20">TP</text><text x="222" y="74" font-size="20">FN</text>
  <text x="124" y="124" font-size="20">FP</text><text x="222" y="124" font-size="20">TN</text>
  <path class="ink hl" d="M98 84 L278 84"/>
  <path class="ink" d="M106 50 L106 136"/>
  <text x="14" y="178" font-size="18">along the row: recall</text>
  <text x="14" y="208" font-size="18">down the column: precision</text>
</svg>
</figure>

A score is not yet a decision. The [[threshold|confidence-threshold]] turns it into one: flag from here up. Lower it, and you catch more and bother more people. Recall can only rise or stay. Precision usually falls.

<predict-q id="p-which" kind="choice">

The fraud team can check 20 payments a day by hand and complains: "Most of what you send us is fine." Which number are they talking about?

- Recall
- <span data-correct>Precision</span>
- Accuracy

<div slot="reveal">

**Precision:** of the flags, how many are right. They cannot see recall at all, because nobody shows them the frauds that were missed. The people who read the flags always complain about precision. Somebody has to speak for the misses.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `LABELS` (1 is fraud, 0 is honest) and `SCORES`, for the 400 payments. `SMALL` holds ten pairs of score and label that you can check by eye.

### Step 1: four counts

By hand first. The ten payments of `SMALL`, sorted by score, with F for fraud:

`0.95 F · 0.80 F · 0.70 · 0.60 F · 0.55 | 0.40 · 0.30 F · 0.20 · 0.10 · 0.05`

The line at 0.5 leaves five on the left. Three are fraud, two are not. On the right, one fraud was missed and four are honest. So TP 3, FP 2, FN 1, TN 4.

<py-cell id="s1-counts" title="Step 1 · fill the four boxes" uses="four_counts">
<script type="text/x-python" data-part="starter">
def four_counts(labels, scores, threshold):
    box = {"TP": 0, "FP": 0, "FN": 0, "TN": 0}
    for label, score in zip(labels, scores):
        flagged = ____                  # a score AT the threshold is flagged too
        if flagged and label:
            box["TP"] += 1
        elif flagged:
            box[____] += 1
        elif label:
            box[____] += 1
        else:
            box["TN"] += 1
    return tuple(box.values())          # in this order: TP, FP, FN, TN

small_scores = [score for score, label in SMALL]
small_labels = [label for score, label in SMALL]
print("ten payments:  TP %d, FP %d, FN %d, TN %d" % four_counts(small_labels, small_scores, 0.5))
print("400 payments:  TP %d, FP %d, FN %d, TN %d" % four_counts(LABELS, SCORES, 0.5))
</script>
<script type="text/x-python" data-part="solution">
def four_counts(labels, scores, threshold):
    box = {"TP": 0, "FP": 0, "FN": 0, "TN": 0}
    for label, score in zip(labels, scores):
        flagged = score >= threshold    # a score AT the threshold is flagged too
        if flagged and label:
            box["TP"] += 1
        elif flagged:
            box["FP"] += 1
        elif label:
            box["FN"] += 1
        else:
            box["TN"] += 1
    return tuple(box.values())          # in this order: TP, FP, FN, TN

small_scores = [score for score, label in SMALL]
small_labels = [label for score, label in SMALL]
print("ten payments:  TP %d, FP %d, FN %d, TN %d" % four_counts(small_labels, small_scores, 0.5))
print("400 payments:  TP %d, FP %d, FN %d, TN %d" % four_counts(LABELS, SCORES, 0.5))
</script>
<script type="text/x-python" data-part="check">
_c = four_counts([1, 0, 1, 0, 0], [0.9, 0.8, 0.1, 0.2, 0.3], 0.5)
assert sum(_c) == 5, f"Every payment belongs in exactly one box. Five payments, but your boxes hold {sum(_c)}."
assert _c == (1, 1, 1, 2), f"Expected TP 1, FP 1, FN 1, TN 2. You have {_c}. Flagged and honest is a false positive."
assert four_counts([1, 1, 1], [0.1, 0.2, 0.9], 0.5) == (1, 0, 2, 0), f"Three frauds, one flagged: TP 1 and FN 2. You have {four_counts([1, 1, 1], [0.1, 0.2, 0.9], 0.5)}. A fraud that is not flagged is a false negative: 'FN'."
assert four_counts([1], [0.5], 0.5) == (1, 0, 0, 0), "A score exactly at the threshold counts as flagged. Use >=."
</script>
<div data-hint>Read the names from the back. Positive or negative is what the rule said. True or false is whether that was right.</div>
<div data-hint><code>score >= threshold</code>, then <code>"FP"</code>, then <code>"FN"</code></div>
</py-cell>

### Step 2: the measures

Some questions have no answer. With no flags at all, "how many of the flags are right?" is 0 divided by 0. Return `None` there, so that nobody averages it by accident.

There is one new name. **[[F1|f1-score]]** joins recall and precision into one number: 2·TP / (2·TP + FP + FN). It is high only when both are high.

<py-cell id="s2-measures" title="Step 2 · which group do you divide by?" uses="four_counts" needs="s1-counts">
<script type="text/x-python" data-part="starter">
def share(part, whole):
    return part / whole if whole else None       # 0 of 0 is not a number

def measures(tp, fp, fn, tn):
    return {"accuracy": share(tp + tn, tp + fp + fn + tn),
            "precision": share(tp, ____),
            "recall": share(tp, ____),
            "false positive rate": share(fp, ____),
            "f1": share(2 * tp, 2 * tp + fp + fn)}

for name, value in measures(*four_counts(LABELS, SCORES, 0.5)).items():
    print(f"{name:20} {value:.1%}")
print("nothing flagged:", measures(0, 0, 20, 380))
</script>
<script type="text/x-python" data-part="solution">
def share(part, whole):
    return part / whole if whole else None       # 0 of 0 is not a number

def measures(tp, fp, fn, tn):
    return {"accuracy": share(tp + tn, tp + fp + fn + tn),
            "precision": share(tp, tp + fp),
            "recall": share(tp, tp + fn),
            "false positive rate": share(fp, fp + tn),
            "f1": share(2 * tp, 2 * tp + fp + fn)}

for name, value in measures(*four_counts(LABELS, SCORES, 0.5)).items():
    print(f"{name:20} {value:.1%}")
print("nothing flagged:", measures(0, 0, 20, 380))
</script>
<script type="text/x-python" data-part="check">
_m = measures(3, 2, 1, 4)
assert _m["precision"] != 0.75 or _m["recall"] != 0.6, "Precision and recall are swapped. Precision divides by all flags, recall by all frauds."
assert _m["precision"] == 0.6, f"The ten payments have 3 right flags of 5: precision 0.6. You have {_m['precision']}. All flags are tp + fp."
assert _m["recall"] == 0.75, f"3 of 4 frauds were caught: recall 0.75. You have {_m['recall']}. All frauds are tp + fn."
assert abs(_m["false positive rate"] - 2 / 6) < 1e-9, f"2 of 6 honest payments were flagged: 0.333. You have {_m['false positive rate']}. All honest payments are fp + tn. The flags are another group."
</script>
<div data-hint>All flags, all frauds, all honest payments: each is the sum of two boxes.</div>
<div data-hint><code>tp + fp</code>, <code>tp + fn</code>, <code>fp + tn</code></div>
</py-cell>

On the 400 payments at 0.5 the counts are TP 15, FP 19, FN 5 and TN 361. That gives accuracy 94.0%, recall 75.0%, precision 44.1%, false positive rate 5.0%, F1 55.6%. One classifier, one threshold, five numbers. "Only 5% of honest customers are bothered" and "more than half of the flags are wrong" are both true: 19 is few out of 380 and many out of 34.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="The same 19 false alarms: 19 of 380 honest payments is 5 percent, 19 of 34 flags is 56 percent.">
  <text x="14" y="34" font-size="19">the same 19 false alarms</text>
  <text x="14" y="74" font-size="18">19 of 380 honest</text><text x="210" y="74" font-size="19">5%</text><text x="270" y="74" font-size="16" class="soft">sounds fine</text>
  <text x="14" y="110" font-size="18">19 of 34 flags</text><text x="210" y="110" font-size="19">56%</text><text x="270" y="110" font-size="16" class="soft">is not</text>
  <path class="ink hl" d="M206 119 Q226 124 250 118"/>
</svg>
</figure>

### Step 3: choose the line

0.5 is only a habit. Start from the need: "We must catch at least 75% of fraud." Among all thresholds that do, take the highest. It flags the fewest payments.

<py-cell id="s3-choose" title="Step 3 · from a wanted recall to a threshold" uses="four_counts" needs="s2-measures">
<script type="text/x-python" data-part="starter">
def highest_threshold(labels, scores, want_recall):
    for t in sorted(set(scores), reverse=____):               # strictest line first
        if ____ >= want_recall:
            return t

print("want recall  threshold  flags  precision")
for want in (0.50, 0.75, 0.85, 0.90, 1.00):
    t = highest_threshold(LABELS, SCORES, want)
    tp, fp, fn, tn = four_counts(LABELS, SCORES, t)
    print(f"{want:11.0%} {t:10.2f} {tp + fp:6} {tp / (tp + fp):10.0%}")
</script>
<script type="text/x-python" data-part="solution">
def highest_threshold(labels, scores, want_recall):
    for t in sorted(set(scores), reverse=True):               # strictest line first
        if measures(*four_counts(labels, scores, t))["recall"] >= want_recall:
            return t

print("want recall  threshold  flags  precision")
for want in (0.50, 0.75, 0.85, 0.90, 1.00):
    t = highest_threshold(LABELS, SCORES, want)
    tp, fp, fn, tn = four_counts(LABELS, SCORES, t)
    print(f"{want:11.0%} {t:10.2f} {tp + fp:6} {tp / (tp + fp):10.0%}")
</script>
<script type="text/x-python" data-part="check">
_t = highest_threshold(LABELS, SCORES, 0.75)
assert _t != min(SCORES), f"You got {_t}, the lowest score of all. It has a recall of 100%, and flags everybody. Start from the highest score: reverse=True."
assert _t == 0.61, f"For a recall of 75% the highest threshold is 0.61. You have {_t}. Compare the recall, not another measure, with want_recall."
assert highest_threshold([1, 0, 1], [0.9, 0.8, 0.7], 1.0) == 0.7, "To catch both frauds of this small list, the line must go down to 0.7."
</script>
<div data-hint><code>measures(...)</code> wants the four counts one by one. The star in <code>measures(*four_counts(...))</code> does that.</div>
<div data-hint><code>True</code> and <code>measures(*four_counts(labels, scores, t))["recall"]</code></div>
</py-cell>

At 0.61 you catch the same 15 frauds as at 0.50, with 5 false alarms instead of 19. That is a free gift, on these 400 payments.

Then look at the end of the table. From 85% to 90% recall is one more fraud, and it takes the flags from 45 to 135. **The last few are expensive**, because their scores lie in the middle of the honest crowd. No threshold repairs that. A better score would.

What a miss and a false alarm cost decides which row you want. [Logistic regression](#/l/1-neural-networks/logistic-regression) works a threshold out from two costs.

### Step 4: all thresholds at once

To compare two classifiers, one threshold each is not fair. So draw every threshold as a point.

- The **[[ROC curve|roc-curve]]** has the false positive rate to the right and recall upwards. A perfect score hugs the top left corner. Guessing gives the diagonal.
- The **[[precision-recall curve|precision-recall-curve]]** has recall to the right and precision upwards. A perfect score hugs the top right corner.

The area under the ROC curve is called [[AUC|auc]]: 1 is perfect, 0.5 is guessing. Between two points the curve is a straight line, so each slice is width times average height.

<py-cell id="s4-curves" title="Step 4 · two curves and an area" uses="four_counts" needs="s2-measures">
<script type="text/x-python" data-part="starter">
def curves(labels, scores):
    roc, pr = [(0.0, 0.0)], []                         # a line above every score flags nothing
    for t in sorted(set(scores), reverse=True):
        m = measures(*four_counts(labels, scores, t))
        roc.append((____, ____))                       # (to the right, upwards)
        pr.append((m["recall"], m["precision"]))
    return roc, pr

def area_under(points):
    return sum((x2 - x1) * ____ for (x1, y1), (x2, y2) in zip(points, points[1:]))

small_roc, small_pr = curves([y for s, y in SMALL], [s for s, y in SMALL])
print("ten payments:", " ".join(f"({x:.2f},{y:.2f})" for x, y in small_roc))
print("area:", round(area_under(small_roc), 3))
roc, pr = curves(LABELS, SCORES)
print("400 payments:", len(roc), "points, area", round(area_under(roc), 3))
</script>
<script type="text/x-python" data-part="solution">
def curves(labels, scores):
    roc, pr = [(0.0, 0.0)], []                         # a line above every score flags nothing
    for t in sorted(set(scores), reverse=True):
        m = measures(*four_counts(labels, scores, t))
        roc.append((m["false positive rate"], m["recall"]))
        pr.append((m["recall"], m["precision"]))
    return roc, pr

def area_under(points):
    return sum((x2 - x1) * (y1 + y2) / 2 for (x1, y1), (x2, y2) in zip(points, points[1:]))

small_roc, small_pr = curves([y for s, y in SMALL], [s for s, y in SMALL])
print("ten payments:", " ".join(f"({x:.2f},{y:.2f})" for x, y in small_roc))
print("area:", round(area_under(small_roc), 3))
roc, pr = curves(LABELS, SCORES)
print("400 payments:", len(roc), "points, area", round(area_under(roc), 3))
</script>
<script type="text/x-python" data-part="check">
assert abs(area_under([(0, 0), (1, 1)]) - 0.5) < 1e-9, f"Under the diagonal lies 0.5. You have {area_under([(0, 0), (1, 1)])}. The average height of a slice is (y1 + y2) / 2."
_r, _p = curves([1, 0], [0.9, 0.1])
assert _r[1] == (0.0, 1.0), f"One fraud above one honest payment: the first point is (0, 1), no false alarm and full recall. You have {_r[1]}. The false positive rate goes to the right, so it comes first."
assert abs(area_under(_r) - 1) < 1e-9, "A perfect order has an area of 1."
assert abs(area_under(roc) - 0.9428) < 0.001, f"The area for the 400 payments is 0.943. You have {area_under(roc):.3f}."
</script>
<div data-hint>The keys are the names from step 2. The false positive rate comes first.</div>
<div data-hint><code>m["false positive rate"], m["recall"]</code>, and <code>(y1 + y2) / 2</code></div>
</py-cell>

An AUC of 0.943 sounds excellent. Keep it in mind for the first experiment.

## Break it

### Experiment 1: a quieter world

<break-it id="b1">

You tested on 380 honest payments and 20 frauds. In production there are ten times as many honest ones for the same 20 frauds. They look like the honest ones you know, so the cell simply counts each of them ten times. The classifier and the threshold of 0.5 stay as they are.

<predict-q id="b1-p" kind="number" answer="7" accept="7" tolerance="3">

The precision was 44%. What is it now, in percent?

<div slot="reveal">

**7.3%.** 15 right flags as before, and 190 false alarms instead of 19: 15 / 205.

</div>
</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · same model, more honest payments" uses="four_counts">
<script type="text/x-python" data-part="starter">
for times in (1, 10):
    scores = FRAUD_SCORES + HONEST * times
    labels = [1] * len(FRAUD_SCORES) + [0] * len(HONEST) * times
    m = measures(*four_counts(labels, scores, 0.5))
    roc, pr = curves(labels, scores)
    print(f"{len(HONEST) * times:5} honest: precision {m['precision']:.1%}, recall {m['recall']:.0%}, "
          f"false positive rate {m['false positive rate']:.1%}, AUC {area_under(roc):.3f}, accuracy {m['accuracy']:.1%}")
</script>
</py-cell>

<div slot="why">

Recall looks only at frauds, and the false positive rate only at honest payments. More honest payments of the same kind change neither, so the ROC curve and its area stay at 0.943. Precision mixes both groups. It fell from 44.1% to 7.3%. And accuracy went *up*, to 94.9%. A threshold of 0.61 suffers too: its false alarms go from 5 to 50, and its precision from 75% to 23%.

So **precision belongs to the classifier and the traffic together**. A precision measured on a test set with 5% fraud, or worse, with 50%, is not the one you will get. You can compute the new one from recall, false positive rate and the share of fraud. That is Bayes' rule, and [Probability](#/l/1-neural-networks/probability) derives it.

</div>
</break-it>

### Experiment 2: who is positive?

<break-it id="b2">

A colleague reports for the same classifier, at the same threshold: "Precision 98.6%, recall 95.0%, F1 96.8%." There is no bug in the arithmetic.

<predict-q id="b2-p" kind="choice">

What happened?

- They moved the threshold
- They used other payments
- <span data-correct>They called "honest" the positive class</span>

<div slot="reveal">

**"Honest" is their positive class.** Then a "true positive" is an honest payment that was let through. There are 361 of those.

</div>
</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same four counts, read the other way" uses="four_counts">
<script type="text/x-python" data-part="starter">
tp, fp, fn, tn = four_counts(LABELS, SCORES, 0.5)
views = {"fraud is positive": measures(tp, fp, fn, tn),
         "honest is positive": measures(tn, fn, fp, tp)}         # every box changes its name
for name, m in views.items():
    print(f"{name:20} precision {m['precision']:.1%}  recall {m['recall']:.1%}  F1 {m['f1']:.1%}  accuracy {m['accuracy']:.1%}")
print(f"average of the two F1: {sum(m['f1'] for m in views.values()) / 2:.1%}")
</script>
</py-cell>

<div slot="why">

Nothing moved except the names. F1 went from 55.6% to 96.8%, because F1 ignores the true negatives, and in the second view those are the caught frauds. The average of both, 76.2%, is a third number that describes neither.

Libraries pick the positive class for you, often the label 1. If your labels are the words "fraud" and "honest", look up which one it took. And write the class into every report: "precision *for fraud*".

</div>
</break-it>

## In real models

What we expect to last:

- **Four counts first.** Ask for them before you discuss any percentage. All the rest follows from them.
- **Name the group you divide by.** "5% false positives" can mean 5% of the honest ones or 5% of the flags.
- **Recall and false positive rate travel. Precision does not.** They hold for new traffic as long as each group looks the same inside.
- **The threshold is a product decision.** The model gives a score. People decide what a miss costs.

<right-now checked="2026-12-26">

**What the documentation says.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **scikit-learn 1.10** cuts at a probability of 0.5 and says that such hard-coded rules are "most certainly not ideal for most use cases". Its `TunedThresholdClassifierCV` picks the threshold that is best for a measure you choose, with cross-validation.
- Its **confusion matrix** has the truth in the rows and the prediction in the columns, and warns that other references may do it the other way round. `ravel()` gives the counts in the order `tn, fp, fn, tp`. Ours is another order, so do not mix them.
- **Google's Machine Learning Crash Course** on accuracy: "Avoid for imbalanced datasets." Recall is for cases where misses are the more expensive mistake.
- **Saito and Rehmsmeier (2015)** write that ROC plots on imbalanced data "can be deceptive with respect to conclusions about the reliability of classification performance", and that precision-recall plots show the share of true positives among the flags.

Sources: [scikit-learn metrics](https://scikit-learn.org/stable/modules/model_evaluation.html) · [scikit-learn thresholds](https://scikit-learn.org/stable/modules/classification_threshold.html) · [Google](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall) · [Saito and Rehmsmeier](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432)

</right-now>

### Where you meet the four counts in AI systems

| System | Positive means | Recall asks | Precision asks |
|---|---|---|---|
| Guardrail against attacks | blocked | How many attacks were stopped? | How many blocks hit an attack? |
| [LLM judge](#/l/11-evals/does-the-judge-agree) | failed the reply | How many bad replies were found? | How many alarms are real? |
| [Search](#/l/9-rag/retrieval-metrics) | returned | Was the right page found? | How much of the list is useful? |
| [Sorting messages](#/l/8-building/project-classification-at-scale) | put in this queue | Did any urgent one go elsewhere? | What is in the queue that should not be? |

A language model that answers "yes" or "no" gives you no threshold to move. It is one point on the curve. You then change the prompt, or ask for a score, and check that the score is any good.

**What to do with this as an engineer**

1. Write down what is positive, and how common it is in production.
2. Report the four counts, recall and precision, and put the "always no" rule beside them.
3. Choose the threshold on practice data, and test it once on data that you did not use for choosing. [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits) shows why.
4. Recompute precision for the real share of positives.

## Go deeper

### Exercise: what the area means

There is a way to the AUC without any curve. Take one fraud and one honest payment at random. How often does the fraud have the higher score? A tie counts half.

By hand for the ten payments: the fraud at 0.95 beats all 6 honest ones, and so does the one at 0.80. The one at 0.60 beats 5, and the one at 0.30 beats 3. That is 20 of 24 pairs, 0.833, which is the area you saw in step 4.

<py-cell id="d1-pairs" title="Exercise · AUC by comparing pairs" uses="four_counts">
<script type="text/x-python" data-part="starter">
def auc_by_pairs(positives, negatives):
    points = 0
    for p in positives:
        for n in negatives:
            if p > n:
                points += 1
            elif ____:
                points += ____
    return points / ____

print("ten payments:", round(auc_by_pairs([s for s, y in SMALL if y], [s for s, y in SMALL if not y]), 4))
print("by pairs:    ", round(auc_by_pairs(FRAUD_SCORES, HONEST), 4))
print("by area:     ", round(area_under(curves(LABELS, SCORES)[0]), 4))
print("squeezed:    ", round(auc_by_pairs([s / 10 for s in FRAUD_SCORES], [s / 10 for s in HONEST]), 4))
</script>
<script type="text/x-python" data-part="solution">
def auc_by_pairs(positives, negatives):
    points = 0
    for p in positives:
        for n in negatives:
            if p > n:
                points += 1
            elif p == n:
                points += 0.5
    return points / (len(positives) * len(negatives))

print("ten payments:", round(auc_by_pairs([s for s, y in SMALL if y], [s for s, y in SMALL if not y]), 4))
print("by pairs:    ", round(auc_by_pairs(FRAUD_SCORES, HONEST), 4))
print("by area:     ", round(area_under(curves(LABELS, SCORES)[0]), 4))
print("squeezed:    ", round(auc_by_pairs([s / 10 for s in FRAUD_SCORES], [s / 10 for s in HONEST]), 4))
</script>
<script type="text/x-python" data-part="check">
assert auc_by_pairs([0.9], [0.1, 0.2]) == 1, f"One fraud above two honest payments wins every pair: 1. You have {auc_by_pairs([0.9], [0.1, 0.2])}. Divide by the number of pairs, positives times negatives."
assert auc_by_pairs([0.5], [0.5]) == 0.5, f"A tie is worth half a point. You have {auc_by_pairs([0.5], [0.5])}."
assert auc_by_pairs([0.1], [0.9]) == 0, "A fraud below an honest payment gets nothing."
assert abs(auc_by_pairs(FRAUD_SCORES, HONEST) - area_under(curves(LABELS, SCORES)[0])) < 1e-9, "The two ways must give the same number."
</script>
<div data-hint>There are as many pairs as frauds times honest payments.</div>
<div data-hint><code>p == n</code>, <code>0.5</code>, <code>len(positives) * len(negatives)</code></div>
</py-cell>

Both ways give 0.9428. The last line shows what AUC does *not* see. We divided all scores by ten, so that none is above 0.1. At a threshold of 0.5 this classifier flags nothing. Its AUC is the same, because only the order counts. So AUC says how well the score *sorts*. It does not say whether 0.8 means 80%, which is called [calibration](#/l/1-neural-networks/logistic-regression), and it does not say how good your threshold is.

It also averages over every threshold, including those you would never use. Most of our ROC area belongs to lines that flag more than 100 honest payments out of 380. Nobody would run those. If only the strict end matters to you, look at the strict end.

### Exercise: one number for the other curve

The precision-recall curve has a summary too: **[[average precision|average-precision]]**. Go through the points from the strictest threshold to the loosest. Each time recall rises, add the *rise* times the precision at that point. scikit-learn defines it as

$$\text{AP} = \sum_n (R_n - R_{n-1})\, P_n$$

where $R_n$ and $P_n$ are recall and precision at the n-th threshold.

<py-cell id="d2-ap" title="Exercise · average precision" uses="four_counts">
<script type="text/x-python" data-part="starter">
def average_precision(points):
    """points: (recall, precision), from the strictest threshold to the loosest."""
    total, before = 0.0, 0.0
    for recall, precision in points:
        total += ____
        before = ____
    return total

for times in (1, 10):
    scores = FRAUD_SCORES + HONEST * times
    labels = [1] * len(FRAUD_SCORES) + [0] * len(HONEST) * times
    roc, pr = curves(labels, scores)
    print(f"{len(HONEST) * times:5} honest: AUC {area_under(roc):.3f}, average precision {average_precision(pr):.3f}, share of fraud {20 / len(labels):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def average_precision(points):
    """points: (recall, precision), from the strictest threshold to the loosest."""
    total, before = 0.0, 0.0
    for recall, precision in points:
        total += (recall - before) * precision
        before = recall
    return total

for times in (1, 10):
    scores = FRAUD_SCORES + HONEST * times
    labels = [1] * len(FRAUD_SCORES) + [0] * len(HONEST) * times
    roc, pr = curves(labels, scores)
    print(f"{len(HONEST) * times:5} honest: AUC {area_under(roc):.3f}, average precision {average_precision(pr):.3f}, share of fraud {20 / len(labels):.3f}")
</script>
<script type="text/x-python" data-part="check">
assert average_precision([(1.0, 0.4)]) == 0.4, f"One step from recall 0 to 1 at precision 0.4 gives 0.4. You have {average_precision([(1.0, 0.4)])}."
_a = average_precision([(0.5, 1.0), (0.5, 0.5), (1.0, 0.6)])
assert abs(_a - 0.8) < 1e-9, f"Half at precision 1, nothing for the point where recall stands still, half at 0.6: 0.8. You have {_a:.3f}. Multiply the precision by recall - before, and then remember this recall."
</script>
<div data-hint>Where recall stands still, the step is 0 wide and adds nothing.</div>
<div data-hint><code>(recall - before) * precision</code>, then <code>recall</code></div>
</py-cell>

With ten times the honest payments the AUC stays at 0.943 and the average precision falls from 0.749 to 0.568. To judge the number, compare it with the share of positives, because random scores land about there: 0.05 and 0.005 here. So never compare two average precisions from data with different shares of positives.

Do not use the straight-line area from step 4 for this curve. The scikit-learn guide warns that a straight line between points gives "an overly-optimistic measure" there. Your sum uses steps.

### Why 2·TP / (2·TP + FP + FN)?

F1 is the *harmonic mean* of precision P and recall R: 2PR / (P + R). Put in P = TP / (TP + FP) and R = TP / (TP + FN), and it simplifies to the formula of step 2. A harmonic mean stays near the smaller of the two. For precision 1.0 and recall 0.1 the ordinary mean is 0.55, and F1 is 0.18.

It treats a missed fraud and a false alarm as equally bad. If they are not, there is a version with a dial, $F_\beta$. With β = 2, recall counts more. With β = 0.5, precision does. Still better is to put a price on both mistakes, as the logistic regression lesson does. A price can be discussed with the people who pay it. A β cannot.

F1 is useful when you must sort many systems by one number and both mistakes matter about equally. It is a poor basis for a launch.

### Four sentences that sound alike

| What people say | Formula | On our payments at 0.5 |
|---|---|---|
| Recall, sensitivity, true positive rate, catch rate | TP / (TP + FN) | 75.0% |
| Specificity, true negative rate | TN / (TN + FP) | 95.0% |
| Precision, positive predictive value | TP / (TP + FP) | 44.1% |
| False positive rate, 1 − specificity | FP / (FP + TN) | 5.0% |

Medicine says sensitivity and specificity, search says recall and precision. You can also report recall *at* a fixed false positive rate, such as 1%. That is one point on the ROC curve, chosen at the strict end. When only that end matters to you, it says more than an AUC.

### More than two classes

With three or more classes there is no single "positive". Take each class in turn as positive and all others as negative. You get a recall and a precision per class. Then someone wants one number:

- **Macro**: the plain average over the classes. A class with 5 examples counts as much as one with 5,000.
- **Weighted**: the average, weighted by the number of examples. Rare classes disappear in it.
- **Micro**: add up the counts of all classes first, then divide. If every example has exactly one label and gets exactly one answer, each mistake is one FP (for the class that was said) and one FN (for the right class). So micro precision, micro recall and accuracy are all the same number.

By hand: class A has 90 examples and 81 right, class B has 10 and 2 right. Recall is 90% and 20%. Macro recall is 55%. Micro recall is 83 / 100 = 83%. Both are correct, and they tell two stories. Report the row per class, and choose the average that matches who gets hurt.

Average with care when a class was never predicted. Its precision is 0 / 0. scikit-learn has a parameter for this, `zero_division`. If it silently becomes 0 or 1, your average moves.

### Twenty frauds are not many

Our recall of 75% is 15 of 20. Suppose another 20 frauds of the same kind had come along. This cell draws 20 from ours, with repeats, 2,000 times. The method is called the [[bootstrap]].

<py-cell id="d3-twenty" title="Try it · another 20 frauds" uses="four_counts">
<script type="text/x-python" data-part="starter">
import random

rng = random.Random(0)
draws = []
for _ in range(2000):
    again = rng.choices(FRAUD_SCORES, k=20)               # 20 frauds, drawn with repeats
    draws.append(sum(score >= 0.5 for score in again) / 20)
draws.sort()
print(f"recall in the middle 95% of the draws: {draws[50]:.0%} to {draws[1949]:.0%}")
</script>
</py-cell>

55% to 90%. So two classifiers with a recall of 75% and 80% on 20 frauds cannot be told apart. **The number of positives decides how much you know**, not the 400 payments. The free gift of step 3 is of the same kind. That 0.61 is better than 0.50 rests on 14 honest payments that happen to lie between them, and we chose it on the same data that we judged it on.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="15 of 20 caught is 75 percent. Another 20 frauds could give anything from 55 to 90 percent.">
  <text x="14" y="32" font-size="18">15 of 20 caught = 75%</text>
  <path class="ink" d="M40 66 L400 66 M40 58 L40 74 M400 58 L400 74"/>
  <path class="ink hl" d="M238 66 L364 66"/>
  <text x="34" y="98" font-size="16" class="soft">0</text><text x="384" y="98" font-size="16" class="soft">100%</text>
  <text x="222" y="98" font-size="17">55%</text><text x="346" y="54" font-size="17">90%</text>
</svg>
</figure>

### Labels you never get

In production, recall is the hard one. You check the flagged payments, so precision comes for free. The payments that you let through are not checked. A miss shows up weeks later as a complaint, or never.

The usual way out: send a small random sample of the *unflagged* ones to a person. Say 5,000 were let through, and you check 200 of them and find 2 frauds. That is 1%, so the estimate is about 50 misses in all. It is rough, since it rests on 2 frauds, and an estimate from 1 would be rougher still. Without such a sample, a falling number of flags can mean less fraud or a blind model, and you cannot tell which.

If flagged payments are blocked, there is a second problem: a blocked payment never shows whether it was honest. Let a small random part through on purpose, if the risk allows it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Precision great in the test, terrible in production | The test set was balanced, the traffic is not | Compute precision for the real share |
| Precision and recall look exchanged | Rows and columns, or the order of the four counts | One hand example with four different counts |
| F1 of 97% and nobody is happy | The common class is the positive one | Print the class name in the report |
| AUC is 0.06 | The score points the other way | 1 − AUC is 0.94: flip the sign |
| AUC is 0.94 and there are no flags | The threshold does not fit the scale of the score | Look at the highest and lowest score |
| Recall of 100% | No positives were missed, or there were none | Print TP + FN |
| Two tools give different counts | `>` against `>=` at the threshold | Try a score exactly on the line |

### Harder exercises

1. Write `precision_for(recall, fpr, share)`: the precision when `share` of the traffic is fraud. Check it with both rows of Experiment 1.
2. Build a second classifier with a higher AUC than ours and a lower precision among its top 20. Which one would the fraud team want?
3. The team can read 20 payments a day. Write recall as a function of the number of flags, and find the recall at 20.

### Interview questions

**Your model has 99% accuracy. Is it good?**
I ask how common the rare class is. If 1% is fraud, "always no" has 99% too. I want the four counts, and recall and precision for the rare class.

**When would you prefer precision, when recall?**
It depends on which mistake is expensive and who can repair it. For a guardrail that blocks customers without review, precision. For a first filter with people behind it, recall, limited by how much they can read.

**ROC or precision-recall curve?**
The ROC curve does not change when the share of positives changes, which is good for comparing classifiers over data sets. It hides how many flags are wrong when positives are rare. In our data the AUC stayed at 0.943 while precision went from 44% to 7%. For rare positives I look at precision-recall, with the real share.

**What does an AUC of 0.8 mean?**
A random positive gets a higher score than a random negative in 80% of pairs. It says nothing about calibration or about one threshold.

**How do you measure recall in production?**
I label a random sample of what was *not* flagged. Otherwise I only see the misses that complain.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Recall, precision and false positive rate: which group does each one divide by?

<div slot="answer">

Recall: all frauds (TP + FN). Precision: all flags (TP + FP). False positive rate: all honest ones (FP + TN).

</div>
</recall-q>
<recall-q id="r2">

Ten times more honest payments of the same kind arrive. What happens to recall, AUC and precision?

<div slot="answer">

Recall and AUC stay, because each looks inside one group or compares the order. Precision falls. Here it went from 44% to 7%.

</div>
</recall-q>
<recall-q id="r3">

What does an AUC of 0.943 say in one sentence, and name one thing it does not say.

<div slot="answer">

A random fraud scores higher than a random honest payment in 94.3% of pairs, with ties counted half. It does not say how good your threshold is, whether scores are true probabilities, or how many flags are right.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sklearn-model-evaluation,sklearn-decision-threshold,saito-pr-vs-roc-2015,google-mlcc-accuracy-precision-recall"></res-list>
