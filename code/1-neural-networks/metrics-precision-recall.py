"""Classical ML 3: precision, recall and the confusion matrix. Every measure from four counts.

Run:  python metrics-precision-recall.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib/four_counts.py. The 400 payments and their scores are made
up with a random generator. No model is trained or called.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. four counts at one threshold
  2. accuracy, precision, recall, false positive rate and F1
  3. choose the threshold from the recall you need
  4. every threshold at once: the ROC and the PR curve
  5. a classifier that never says fraud
  6. ten times more honest payments
  7. AUC by counting pairs
  8. average precision
  9. how much 20 frauds can tell you
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from four_counts import FRAUD_SCORES, HONEST, LABELS, SCORES, SMALL, area_under, curves, four_counts, highest_threshold, measures


def section(title):
    print(f"\n--- {title}")


def near(a, b, tolerance=0.0006):
    return abs(a - b) < tolerance


def show(counts):
    print("TP %3d  FP %3d  FN %3d  TN %3d  " % counts + "  ".join(f"{k} {'none' if v is None else f'{v:.3f}'}" for k, v in measures(*counts).items()))


section("1 and 2. four counts, five measures")
small = four_counts([y for _, y in SMALL], [s for s, _ in SMALL], 0.5)
show(small)
assert small == (3, 2, 1, 4)
half = four_counts(LABELS, SCORES, 0.5)
show(half)
assert half == (15, 19, 5, 361)
m = measures(*half)
assert near(m["accuracy"], 0.94) and near(m["precision"], 0.441) and m["recall"] == 0.75 and m["false positive rate"] == 0.05 and near(m["f1"], 0.556)

section("3. the threshold for a wanted recall")
wanted = {}
for want in (0.5, 0.75, 0.85, 0.9, 1.0):
    t = highest_threshold(LABELS, SCORES, want)
    tp, fp, fn, tn = four_counts(LABELS, SCORES, t)
    wanted[want] = t, tp + fp, round(tp / (tp + fp), 2)
    print(want, wanted[want])
assert wanted == {0.5: (0.77, 10, 1.0), 0.75: (0.61, 20, 0.75), 0.85: (0.47, 45, 0.38), 0.9: (0.27, 135, 0.13), 1.0: (0.25, 155, 0.13)}

section("4. curves")
roc, pr = curves(LABELS, SCORES)
print(len(roc), "ROC points, area", round(area_under(roc), 3))
assert near(area_under(roc), 0.943)

section("5. never fraud")
never = four_counts(LABELS, SCORES, 1.1)
show(never)
assert never == (0, 0, 20, 380) and measures(*never)["precision"] is None and near(measures(*never)["accuracy"], 0.95)

section("6. ten times the honest payments")
more_scores, more_labels = FRAUD_SCORES + HONEST * 10, [1] * 20 + [0] * 3800
for t in (0.5, 0.61):
    show(four_counts(more_labels, more_scores, t))
assert four_counts(more_labels, more_scores, 0.5) == (15, 190, 5, 3610)
assert four_counts(more_labels, more_scores, 0.61) == (15, 50, 5, 3750)
assert near(area_under(curves(more_labels, more_scores)[0]), 0.943)

section("7. AUC by pairs")


def auc_by_pairs(positives, negatives):
    points = sum(1 if p > n else 0.5 if p == n else 0 for p in positives for n in negatives)
    return points / (len(positives) * len(negatives))


print(round(auc_by_pairs(FRAUD_SCORES, HONEST), 4), round(area_under(roc), 4))
assert abs(auc_by_pairs(FRAUD_SCORES, HONEST) - area_under(roc)) < 1e-12
assert near(auc_by_pairs([s for s, y in SMALL if y], [s for s, y in SMALL if not y]), 20 / 24)

section("8. average precision")


def average_precision(points):
    total, before = 0.0, 0.0
    for recall, precision in points:
        total += (recall - before) * precision
        before = recall
    return total


more_pr = curves(more_labels, more_scores)[1]
print(round(average_precision(pr), 3), round(average_precision(more_pr), 3))
assert near(average_precision(pr), 0.749) and near(average_precision(more_pr), 0.568)

section("9. another 20 frauds")
rng = random.Random(0)
draws = sorted(sum(s >= 0.5 for s in rng.choices(FRAUD_SCORES, k=20)) / 20 for _ in range(2000))
print("recall, middle 95% of 2,000 draws:", draws[50], "to", draws[1949])
assert (draws[50], draws[1949]) == (0.55, 0.9)
print("\nAll checks passed.")
