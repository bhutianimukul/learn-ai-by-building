# Claims sheet: 1-neural-networks/logistic-regression

All pages opened on 2026-12-26. The Google paper was downloaded from Google's own address and read as extracted text. The others came through a fetch tool that returns quoted extracts.

All calls in the lesson are made up (`code/_lib/yes_no.py`). Every number in the prose is printed by a cell or by `code/1-neural-networks/logistic-regression.py`, which asserts the main ones.

The training set is one random draw (seed 6) out of twelve that were tried. It was picked because its weights lie close to the planted ones. The lesson therefore gives the range over all twelve draws (0.42 to 1.09 for the weight of length).

| Claim | Quote | Source |
|---|---|---|
| Google used this model for ads | "Methods such as regularized logistic regression are a natural fit for this problem setting. It is necessary to make predictions many billions of times per day" | https://research.google.com/pubs/archive/41159.pdf, section 2 (KDD, August 2013) |
| The gradient | "(pt − yt)xt, and this gradient is all we will need for optimization purposes" | same, section 3 |
| Thinning and weighing back | "Any query for which at least one of the ads was clicked. A fraction r ∈ (0, 1] of the queries where none of the ads were clicked"; "would lead to significantly biased predictions"; weight 1/r; "even fairly aggressive sub-sampling of unclicked queries has a very mild impact on accuracy" | same, section 4.6 |
| Calibration | "Accurate and well-calibrated predictions are not only essential to run the auction"; "we can use a calibration layer to match predicted CTRs to observed click–through rates" | same, section 7 |
| Average guess equals the rate | "the average predicted expectation equals the average label"; "assuming that you have no regularization and that your algorithm has converged" | https://developers.google.com/machine-learning/guides/rules-of-ml, rule 14 |
| Library defaults | `alpha=1.0`, `max_iter=100`, `class_weight=None`; "`C` was deprecated in version 1.10 and will be removed in 1.14"; "equivalent to `C=1/alpha`" | https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html |
| Penalty on by default | "Regularization is applied by default, which is common in machine learning but not in statistics." | https://scikit-learn.org/stable/modules/linear_model.html |
| Calibration of logistic regression | "more likely to return well calibrated predictions by itself" | https://scikit-learn.org/stable/modules/calibration.html |
| Probes | "linear classifiers that use residual stream activations to predict when a sleeper agent trojan model will choose to “defect”"; AUROC 99.3% with one contrast pair, above 99% with similar questions; "it is possible that the salience of this feature is an artifact of our backdoor insertion process" | https://www.anthropic.com/research/probes-catch-sleeper-agents (2024-04-23) |

## Could not confirm

- The text of The Elements of Statistical Learning (no PDF was served today). Nothing is quoted from it.
- scikit-learn was not run. The page says so.
- How Google's present ad system works. The paper is from 2013, and the card says so.

## Browser list

- Play at 390 px: 120 marks, the ring on the selected call, the table, both themes.
- Flow: the four-choice steps, and the message before any training.
- Step 2 trains 4,100 steps over 120 rows and the second exercise 22,000 over 6: time them in the browser.
