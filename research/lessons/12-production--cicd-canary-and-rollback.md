# Claims sheet: 12-production/cicd-canary-and-rollback

Written 2026-12-26. All pages opened that day and read in the page's own text.

## Where the numbers come from

Every rate, hour and count comes from `code/_lib/canary.py`, a seeded simulation with settings that we invented (traffic, 90 and 82 right in 100, 1 error in 100, 1 answer in 4 judged). `code/12-production/cicd-canary-and-rollback.py` asserts them. No model and no rollout tool was run. The page says so.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Definition of canarying | "a partial and time-limited deployment of a change in a service and its evaluation" | sre.google/workbook/canarying-releases |
| Control | "the remainder of the service is 'the control'" | same |
| 20% errors at 5% traffic | "an overall error rate of only 1%" | same |
| Before and after | "the degradation may very well have happened in the control system too" | same |
| How many metrics | "the top few metrics to use in canary evaluations (perhaps no more than a dozen)" | same |
| One at a time | "We strongly advise running only one canary deployment at a time." | same |
| Teeing | "the canary deployment serves the copy and discards the responses" | same |
| Argo: failure | "causes the Rollout to abort, setting the canary weight back to zero" | argo-rollouts docs, Analysis |
| Argo: inconclusive | "Inconclusive runs causes a rollout to become paused at its current step. Manual intervention is then needed to either resume the rollout, or abort." | same |
| Argo: fields | `setWeight`, `interval`, `successCondition` | same |
| OpenAI: numbers looked good | "offline evaluations—especially those testing behavior—generally looked good"; the A/B tests "seemed to indicate that the small number of users who tried the model liked it" | openai.com/index/expanding-on-sycophancy, 2025-05-02 |
| OpenAI: testers | "some expert testers had indicated that the model behavior 'felt' slightly off" | same |
| OpenAI: times | rollout from 24 April, complete 25 April, full rollback started on Monday, "took around 24 hours" | same |
| Anthropic: canary groups | "Engineering teams perform spot checks and deploy to small \"canary\" groups first." | anthropic.com/engineering/a-postmortem-of-three-recent-issues, 2025-09-17 |
| Anthropic: evals | "simply didn't capture the degradation users were reporting" | same |
| Haybittle–Peto | p of 0.001 at interim looks, the usual 0.05 at the end | Wikipedia. The original papers were not opened |

## Could not confirm

- That "many teams automate the rollback and keep a person on the promotion". It is our advice, worded as common practice. No source was looked for.
- Whether Argo's traffic split is by user. The page tells the reader to check.
- 3 standard errors is our own choice for the simulation. It is not the Haybittle–Peto bound for continuous looks, and the page says "we borrow the idea".

## Browser list

- `<canary-bench>`: the chart at 390 px and in both themes. The label "new version worse" near the bottom line, and the vertical line at the first hour for "30% more errors".
- The choice "nothing" at 1% ends with "Ask a person after 48 hours" for some releases: check the axis label "hour 48".
- The flow at both widths with each of the five releases, and the step after a rollback (dashed arrow to the new version).
- `$$…$$` in step 2 renders. The quotes inside quotes around "canary" in the Anthropic sentence read well.
