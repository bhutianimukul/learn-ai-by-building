# Claims sheet: 1-neural-networks/linear-regression

All pages opened on 2026-12-26 through a fetch tool that returns quoted extracts.

All data in the lesson is made up (`code/_lib/line_fit.py`). Every number in the prose is printed by a cell and asserted in `code/1-neural-networks/linear-regression.py`.

| Claim | Quote | Source |
|---|---|---|
| `predict_linear` | "predicts the value of time series `t` seconds from now, based on the range vector `v`, using simple linear regression"; "must have at least two float samples"; "should only be used with gauges" | https://prometheus.io/docs/prometheus/latest/querying/functions/ |
| `deriv` | "calculates the per-second derivative of each float time series in the range vector `v`, using simple linear regression" | same |
| Collinear columns | "the least squares estimate becomes highly sensitive to random errors" | https://scikit-learn.org/stable/modules/linear_model.html (1.10.0) |
| Library method and cost | "the least squares solution is computed using the singular value decomposition of X"; cost O(max(n, p) min(n, p)²) | same |
| Ridge | "imposing a penalty on the size of the coefficients"; "more robust to collinearity" | same |
| Interpretable first model | Rule #14: "Each prediction is interpretable as a probability or an expected value." | https://developers.google.com/machine-learning/guides/rules-of-ml |
| Book edition | "Download the book PDF (corrected 12th printing Jan 2017)" | https://hastie.su.domains/ElemStatLearn/main.html |
| Scaling laws on log axes | Figure 1 plots test loss against compute, dataset size and parameters on logarithmic axes with power-law fits; "a power-law relationship with each individual factor" | https://arxiv.org/abs/2001.08361 |

## Could not confirm

- The text of The Elements of Statistical Learning: the PDF links did not return a PDF today. The lesson quotes nothing from it and lists it only as a book to read.
- The PromQL expression was not run. The page says so.

## Browser list

- Play: sliders, hour buttons, "10 steps downhill" (the slope slider's end is 30), the line clipped at the top, at 390 px and in both themes.
- Flow: the five-column table at 390 px; the three lines under it stay inside the picture.
- Step 3 runs 6,100 descent steps over 40 rows: time it in the browser.
