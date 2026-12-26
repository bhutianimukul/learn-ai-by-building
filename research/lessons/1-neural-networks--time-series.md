# Claims sheet: 1-neural-networks/time-series

All pages opened on 2026-12-26 through a fetch tool that returns quoted extracts.

All traffic in the lesson is made up (`code/_lib/day_counts.py`, seed 1, the first one tried; seeds 2 to 5 were also looked at and gave the same order of the three methods at day 70). Every number in the prose is printed by a cell or by `code/1-neural-networks/time-series.py`.

| Claim | Quote | Source |
|---|---|---|
| Naive | "we simply set all forecasts to be the value of the last observation" | https://otexts.com/fpp3/simple-methods.html |
| Seasonal naive | "equal to the last observed value from the same season" | same |
| Simple methods as benchmarks | "the new method is not worth considering" | same |
| Backtest | "evaluation on a rolling forecasting origin" | https://otexts.com/fpp3/tscv.html |
| Percentage errors break at zero, and punish forecasts that are too high more; scaled errors | paraphrased by the fetch tool | https://otexts.com/fpp3/accuracy.html |
| Step variable; dummy variable trap | "A step variable takes value zero before the intervention and one from the time of intervention onward." | https://otexts.com/fpp3/useful-predictors.html |
| 80% = 1.28 and 95% = 1.96 standard deviations; intervals widen | "they usually increase in length as the forecast horizon increases" | https://otexts.com/fpp3/prediction-intervals.html |
| TimeSeriesSplit | "would lead to training on future data and evaluating on past data"; `n_splits=5, max_train_size=None, test_size=None, gap=0`; "Number of samples to exclude from the end of each train set before the test set." | https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html (1.10.0) |
| Prometheus | "using simple linear regression"; `double_exponential_smoothing` behind `promql-experimental-functions`; "In Prometheus V2 this function was called `holt_winters`. This caused confusion" | https://prometheus.io/docs/prometheus/latest/querying/functions/ |
| N-BEATS, about 11% over a statistical benchmark | paraphrase of the abstract by the fetch tool | https://arxiv.org/abs/1905.10437 |

## Could not confirm

- scikit-learn, Prometheus and N-BEATS were not run. The page says so for the libraries, and gives the N-BEATS figure as the authors' claim.
- The table "Which method, when" and the bug table are common practice, not sourced.

## Browser list

- Play at 390 px: 84 days, the forecast line, the labels "known" and the axis, the jump, both themes.
- Flow at 390 px: seven columns of three digits, five rows, three score lines at the end (lowest text at y = 354). Also with a horizon of 1 to 6 days.
- `<th scope="row">` rows of the score table in the light theme.
