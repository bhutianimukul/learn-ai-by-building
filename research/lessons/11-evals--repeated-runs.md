# Claims sheet: 11-evals/repeated-runs

Checked 2026-12-26. Quotes were found in the text of the PDFs and of the page on that day.

## Our data

- No model runs. The three agents are stand-ins in `code/_lib/repeats.py`: a weighted coin per task, with chances we chose. The page says so in "What runs on this page", in the box, and in the note.
- Seed 212 was picked because all three stand-ins then pass exactly 60 of 80. The library file says so. The page says "all pass 60 of 80" and does not mention the choice of seed.
- `code/11-evals/repeated-runs.py` asserts every number that the lesson prints.
- "Run again" in the box uses another random generator (mulberry32).

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Definition of pass^k | "defined as the chance that all k i.i.d. task trials are successful, averaged across tasks" | Yao et al., arxiv.org/abs/2406.12045, 2024-06-17, section 3 |
| pass@k | "the chance that at least one out of k i.i.d. task trials is successful" | same |
| Estimators | pass^k = E[C(c,k) / C(n,k)], pass@k = 1 − E[C(n−c,k) / C(n,k)], "unbiased estimates" | same |
| 61.2% retail | table 2, gpt-4o, function calling | same |
| pass^8 under 25% | "pass^8 drops to < 25%" (section 5.1); "to as low as ∼25% for pass^8 on τ-retail" (introduction) | same |
| Temperatures | "The LM temperature is 0.0 for agent and 1.0 for user." | same, section 5 |
| Cost | "the agent / user simulation costs are $0.38 / $0.23 per task respectively" | same, section 5.1. The paper then says "around 200 dollars" for one trial per task, which does not follow from these for 115 retail tasks, so the lesson leaves the 200 out. 61 and 610 dollars are our arithmetic for 100 tasks |
| Opposite stories | "By k=10, they tell opposite stories: pass@k approaches 100% while pass^k falls to 0%." | anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09 |
| Which to use | "pass@k for tools where one success matters, pass^k for agents where consistency is essential" | same |
| Clean start | "Each trial should be “isolated” by starting from a clean environment." | same |
| Git history | "we observed Claude gaining an unfair advantage on some tasks by examining the git history from previous trials" | same |
| 0% | "a 0% pass rate across many trials (i.e. 0% pass@100) is most often a signal of a broken task, not an incapable agent" | same |
| Temperature | "we advise against this practice, unless the purpose is to study the model at the new temperature" | Miller, arxiv.org/abs/2411.00640, section 3.3 |
| Variance with K attempts | "Var(µ̂|K = 1) × (1 + 2/K)/3" | same, section 3.1. Our formula gives the same ratios for K = 2, 4 and 6 |

## Ours, not sourced

- "The tasks differ" for τ-bench, from 0.612⁸ = 2.0% against about 25%. Marked as inferred on the page.
- The names steady, mixed and split. The table for choosing k, the bug table, the production advice, the comparison with flaky tests.

## Could not confirm

- Repeated-run numbers of a current model on a public agent benchmark. Not searched further. No wild card added.

## Browser list

- `<runs-lab>` at 390 px and wide: ten marks per row, arrow keys and Enter, task buttons, the slider, "Run again". On a phone the marks go under the task name.
- The curves in both themes: green solid, accent solid, grey dashed. The grey line hides behind pass^k for the steady agent in part.
- Flow `k-attempts` for k = 1, 3, 8 and 10, for a task with 0 of 10 (Split) and 10 of 10. Long products are shortened with "…".
- Superscript k (ᵏ) and ⁸ in the handwriting font of the notes.
- The formula with a fraction renders with KaTeX.
