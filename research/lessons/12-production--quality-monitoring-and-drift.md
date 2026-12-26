# Claims sheet: 12-production/quality-monitoring-and-drift

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

`code/_lib/quality_watch.py`, a seeded simulation with invented shares, rates and events. `code/12-production/quality-monitoring-and-drift.py` asserts every number. The widget holds a copy. A script compared both on 525 days (5 stories, 5 sample sizes, 21 days): same rates, ranges, drift, flags and advice.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Sample live traffic | "you can sample live traces and run evaluators against them asynchronously" | hamel.dev, evals FAQ |
| Range in production | "track confidence intervals for production metrics. If the lower bound crosses your threshold, investigate further." | same |
| Role of monitoring | "Production monitoring kicks in post-launch to detect distribution drift and unanticipated real-world failures" | anthropic.com, Demystifying evals |
| Its weak points | "Reactive", "Signals can be noisy", "Lacks ground truth for grading" | same |
| Zoomcamp chain | "calculate Evidently results. We store them in PostgreSQL, then expose them through Grafana dashboards"; "Separate service health, model performance, data quality, and drift indicators." | GitHub, module 5 README |
| Evidently, up to 1,000 rows in the reference | chi-squared for categories, "=< 0.05 means drift" | docs.evidentlyai.com, Data drift |
| Evidently, more than 1,000 | Jensen–Shannon, "threshold = 0.1 by default" | same |
| PSI by name | "default threshold: 0.1" | docs.evidentlyai.com, Customize data drift |
| Text drift | a domain classifier; "characteristic words that help identify whether a given sample belongs to reference or current" | Data drift |

The formula for the average PSI of a quiet day, (B − 1)(1/n + 1/m), follows from the usual chi-squared approximation. The lesson checks it by simulation and says where it is too low.

## Could not confirm

- Where the 0.1 habit comes from. The lesson calls it a habit and names no origin.
- The full text of Yurdakul and Naranjo on PSI. Not cited.

## Browser list

- `<drift-desk>`: both charts at 390 px and wide; the switch between them on resize; the day slider by keyboard; both themes; flagged days are squares.
- The flow for month A day 18, B day 16 and D day 16 on both widths, mainly the last step's text lines.
- Step 4 and exercise 2 are the slowest cells.
- The `ask` wild card is also used by the alerts lesson.
