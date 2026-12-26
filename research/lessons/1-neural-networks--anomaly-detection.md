# Claims sheet: 1-neural-networks/anomaly-detection

All pages opened on 2026-12-26. Web pages through a fetch tool that returns quoted extracts; the paper as a PDF, read as text.

All metrics in the lesson are made up (`code/_lib/metric_stream.py`, data seed 1, forest seed 1). A first draft of the generator with three data seeds showed the same pattern. The places of the faults were checked over forest seeds 1 to 10: A first or second and C from 277 to 331 on raw numbers; C, A, B always 1, 2, 3 on differences. Every number in the prose is printed by a cell or by `code/1-neural-networks/anomaly-detection.py`.

| Claim | Quote | Source |
|---|---|---|
| Few and different | anomalies are "'few and different', which make them more susceptible to isolation than normal points" | https://www.lamda.nju.edu.cn/publication/icdm08b.pdf (2008) |
| Score, c(n), height limit | equations 1 and 2; "l = ceiling(log2 ψ)" | same |
| Reading of the score | "very close to 1, then they are definitely anomalies"; "much smaller than 0.5, then they are quite safe to be regarded as normal instances" | same |
| 256 rows, 100 trees | "setting ψ to 2^8 or 256 generally provides enough details"; "path lengths usually converge well before t = 100" | same |
| Small samples: 0.67 against 0.91 | "When using the entire sample, iForest reports an AUC of 0.67. When using a sub-sampling size of 128, iForest achieves an AUC of 0.91." (4,096 instances, generated) | same |
| Training cost | "O(tψ log ψ)" | same |
| z ceiling, robust z, 3.5 | "the maximum Z-score is at most" (n−1)/√n; "modified Z-scores with an absolute value of greater than 3.5 be labeled as potential outliers" | https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm |
| scikit-learn defaults and sign | `n_estimators=100, max_samples='auto', contamination='auto'`; "The lower, the more abnormal." | https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html (1.10.0) |
| Novelty and outlier detection | "The training data is not polluted by outliers" | https://scikit-learn.org/stable/modules/outlier_detection.html |
| Prometheus | `mad_over_time` only with `promql-experimental-functions` | https://prometheus.io/docs/prometheus/latest/querying/functions/ |
| Durations | "we do not recommend using durations as part of your SLO-based alerting criteria" | https://sre.google/workbook/alerting-on-slos/ |

## Could not confirm

- scikit-learn and Prometheus were not run. The page says so.
- The table "Which detector, when", the bug table and the token-loop example are common practice, not sourced.

## Browser list

- Play at 390 px: two lines of 336 points, up to 20 rings on each, letters A, B, C beside "day 7" on the axis (A is at day 7.9: check that they do not touch), both themes.
- Flow at 390 px: 64 points, the shrinking box, the dashed cut, the score lines (lowest text at y = 330). For the spike, one cut is enough.
- Time of Step 4 and of Experiment 2 in the browser: 0.35 s and 0.26 s in terminal Python.
