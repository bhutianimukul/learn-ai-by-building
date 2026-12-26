"""Supplied, working version of what the lesson 1-neural-networks/metrics-precision-recall builds.

Every measure of a yes/no classifier comes from four counts. The data: 400 card payments, 20 of them fraud, each
with a score between 0.01 and 0.99 (higher means "looks more like fraud").

The payments do not exist and no model was trained. The scores were drawn once with Python's random generator
(seed 7) and rounded to two decimals: a normal number with mean 1 and spread 1.2 for fraud, mean -1.6 and spread 1
for honest payments, each squashed to 0..1 with the sigmoid. We chose these settings so that the effects can be seen.

Standard library only. The two blocks between the r-quotes are plain JSON, so the page's widget reads this file.
widgets/metrics-precision-recall.js is a port of the functions: if they change, change that copy too.
"""
import json

FRAUD_SCORES = json.loads(r"""
[0.91, 0.9, 0.88, 0.83, 0.83, 0.83, 0.82, 0.81, 0.79, 0.77, 0.68, 0.67, 0.67, 0.65, 0.61, 0.48, 0.47, 0.27, 0.26, 0.25]
""")
# score: how many honest payments got it
HONEST_SCORES = json.loads(r"""
{"0.76": 1, "0.74": 1, "0.70": 2, "0.63": 1, "0.60": 1, "0.58": 1, "0.57": 1, "0.56": 2, "0.55": 2, "0.53": 2,
 "0.52": 1, "0.50": 4, "0.49": 2, "0.48": 1, "0.47": 6, "0.46": 4, "0.45": 2, "0.43": 5, "0.42": 4, "0.41": 1,
 "0.40": 2, "0.39": 3, "0.38": 3, "0.37": 5, "0.36": 8, "0.35": 4, "0.34": 7, "0.33": 4, "0.32": 6, "0.31": 7,
 "0.30": 5, "0.29": 4, "0.28": 10, "0.27": 5, "0.26": 10, "0.25": 8, "0.24": 9, "0.23": 7, "0.22": 12, "0.21": 9,
 "0.20": 8, "0.19": 13, "0.18": 4, "0.17": 12, "0.16": 11, "0.15": 13, "0.14": 9, "0.13": 11, "0.12": 9, "0.11": 9,
 "0.10": 14, "0.09": 12, "0.08": 12, "0.07": 13, "0.06": 11, "0.05": 11, "0.04": 12, "0.03": 13, "0.02": 7, "0.01": 4}
""")
HONEST = [float(score) for score, many in HONEST_SCORES.items() for _ in range(many)]
SCORES = FRAUD_SCORES + HONEST
LABELS = [1] * len(FRAUD_SCORES) + [0] * len(HONEST)          # 1 is fraud, 0 is honest

# ten payments to check by hand: score, label
SMALL = [(0.95, 1), (0.80, 1), (0.70, 0), (0.60, 1), (0.55, 0), (0.40, 0), (0.30, 1), (0.20, 0), (0.10, 0), (0.05, 0)]


def four_counts(labels, scores, threshold):
    """(TP, FP, FN, TN). A payment is flagged when its score is at least the threshold."""
    tp = fp = fn = tn = 0
    for label, score in zip(labels, scores):
        flagged = score >= threshold
        if flagged and label:
            tp += 1
        elif flagged:
            fp += 1
        elif label:
            fn += 1
        else:
            tn += 1
    return tp, fp, fn, tn


def measures(tp, fp, fn, tn):
    """None where the question makes no sense, such as the precision of zero flags."""
    share = lambda part, whole: part / whole if whole else None
    return {"accuracy": share(tp + tn, tp + fp + fn + tn),
            "precision": share(tp, tp + fp),
            "recall": share(tp, tp + fn),
            "false positive rate": share(fp, fp + tn),
            "f1": share(2 * tp, 2 * tp + fp + fn)}


def highest_threshold(labels, scores, want_recall):
    """The highest threshold whose recall is at least want_recall. It gives the fewest flags."""
    for t in sorted(set(scores), reverse=True):
        if measures(*four_counts(labels, scores, t))["recall"] >= want_recall:
            return t


def curves(labels, scores):
    """(ROC points, PR points), from the strictest threshold to the loosest."""
    roc, pr = [(0.0, 0.0)], []
    for t in sorted(set(scores), reverse=True):
        m = measures(*four_counts(labels, scores, t))
        roc.append((m["false positive rate"], m["recall"]))
        pr.append((m["recall"], m["precision"]))
    return roc, pr


def area_under(points):
    """The area under straight lines between the points."""
    return sum((x2 - x1) * (y1 + y2) / 2 for (x1, y1), (x2, y2) in zip(points, points[1:]))


assert (len(SCORES), sum(LABELS)) == (400, 20)
