# Claims sheet: 1-neural-networks/metrics-precision-recall

Written 2026-12-26. The pages were downloaded on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/1-neural-networks/metrics-precision-recall.py`, which asserts them. The 400 scores are made up: drawn once with Python's random generator (seed 7, settings in `code/_lib/four_counts.py`), with settings chosen so that the effects can be seen. No model was trained. scikit-learn was not run.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| 0.5 is a hard-coded default | "While these hard-coded rules might at first seem reasonable as default behavior, they are most certainly not ideal for most use cases." | https://scikit-learn.org/stable/modules/classification_threshold.html (1.10.0) |
| TunedThresholdClassifierCV | "tunes this threshold using an internal cross-validation. The optimum threshold is chosen to maximize a given metric." | same |
| Rows are the truth | "each row corresponding to the true class (Wikipedia and other references may use different convention for axes)" | https://scikit-learn.org/stable/modules/model_evaluation.html |
| Order of ravel | "tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel().tolist()" | same |
| Average precision | "AP = sum_n (R_n - R_{n-1}) P_n"; "With random predictions, the AP is the fraction of positive samples." | same |
| No straight lines under the PR curve | "a linear interpolation of points on the precision-recall curve provides an overly-optimistic measure of classifier performance" | same |
| Macro, weighted; zero_division | "\"macro\" simply calculates the mean of the binary metrics, giving equal weight to each class"; "this behavior can be changed using the zero_division parameter" | same |
| Accuracy on imbalanced data | "Avoid for imbalanced datasets."; recall: "Use when false negatives are more expensive than false positives." | https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall |
| ROC can deceive | "the visual interpretability of ROC plots in the context of imbalanced datasets can be deceptive with respect to conclusions about the reliability of classification performance"; PRC plots "evaluate the fraction of true positives among positive predictions" | https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432 (abstract; published March 4, 2015) |

## Could not confirm, or our own judgement

- "Libraries pick the positive class for you, often the label 1": stated in general, not quoted.
- Naming in medicine and search, the advice on F1, sampling unflagged payments: common practice or our judgement, no source given on the page.

## Browser list

1. `<count-lab>` opens at 0.50: 15, 5, 19, 361. At 0.61: 15, 5, 5, 375. With 3,800 honest payments at 0.50: 190 false positives, precision 7.3%.
2. At a threshold of 1.00: precision "none", and no dot in the right plot. The flow then says that precision does not exist.
3. 390 px: controls, picture, table, list and curves stack. Text in the two small plots stays inside the picture.
4. The figure in The idea floats beside the text and does not cover the table.
5. The formula of average precision and F with β render with KaTeX.
