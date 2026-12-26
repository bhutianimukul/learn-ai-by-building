# Claims sheet: 11-evals/online-evals-and-ab-tests

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Share of tests with a mismatch | "approximately 6% of experiments at Microsoft exhibit an SRM" | https://exp-platform.com/Documents/2019_KDDFabijanGupchupFuptaOmhoverVermeerDmitriev.pdf (KDD 2019) |
| Do not read the result | "SRMs are a critical data quality issue that needs to be investigated and resolved before a conclusive decision on the result of an experiment can be reached" | same |
| An analyst | "The SRM is critical. The analysis is completely untrustworthy." | same |
| Guardrail metrics | "which we do not want to significantly harm when making a ship decision. We call these metrics Guardrail metrics." | https://www.exp-platform.com/Documents/2017-08%20KDDMetricInterpretationPitfalls.pdf |
| Novelty | section 5.10, "Novelty and Primacy Effects" | same |
| Unit | "The units are assumed to be independent. On the web, the user is the most common experimentation unit" | https://www.exp-platform.com/Documents/GuideControlledExperiments.pdf (KDD 2007) |
| Same version for a user | "It is important that the user receive a consistent experience throughout the experiment" | same |
| A/A tests | "Continuously run A/A tests in parallel with other experiments."; "Are the results showing non-significant results 95% of the time?" | same |
| Peeking | "Try 26.1% – more than five times what you probably thought the significance level was."; "or you call off the experiment after 150 observations"; "a significance test after every observation" | https://www.evanmiller.org/how-not-to-run-an-ab-test.html (2010-04-18) |
| Size | "This formula is a good rule of thumb: n = 16 σ²/δ²". That this means about 4 times in 5 is our own check: 2 × (1.96 + 0.84)² = 15.7 | same |
| Two jobs | "CI evals protect against known regressions before deployment. Online monitoring find failures in production traffic and estimate how often they occur." | https://hamel.dev/blog/posts/evals-faq/ |
| Cost of an A/B test | "Slow; days or weeks to reach significance and requires sufficient traffic"; "Less signal on the underlying “why”" | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents (2026-01-09) |
| Sampling | "to control costs, you may want to set a filter to only apply the evaluator to 10% of traces. In order to do this, you would set the sampling rate to 0.1." | https://docs.langchain.com/langsmith/online-evaluations-llm-as-judge |
| Price | "A typical evaluation costs $0.01-0.10 per assessment."; "Model costs depend on the judge model and input size." | https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge |
| Offline alone | "only under strong assumptions that are hard to verify and can change over time"; "we continue to pair them with online experiments" | https://engineering.atspotify.com/2026/11/when-can-you-ship-on-offline-evals-alone (2026-11-19) |
| Bias by version | "The important distinction is not whether the judge is biased, but whether the bias depends on the treatment arm."; "It can even flip the sign, making a worse version look better." | same |
| Wild card | reused entry `cursor-semantic-search-ab`, not opened again today | https://cursor.com/blog/semsearch |

Computed here (code/11-evals/online-evals-and-ab-tests.py, simulated data): 4.31 standard errors, 1 in about 60,000; 980 and 775 of 9,885; 69.7, 69.3 and 6.5%; 1,000 and 979 of 2,000; 12 and 45 of 200; 3,968 against 3,457 and +1.2 to +4.1; 1,936 to 30,976 users; +6, +8 and 0 points. The widget gives the same results as Python in 300 random settings.

Our own choices, said so on the page or here: the limit of 3.5, the simulation's settings, "50 to 100 answers from each version", "below a few thousand users" (from the size formula with this simulation's spread).

## Could not confirm

- A limit used by Microsoft for the mismatch (0.0005 is repeated by others; the original page answered 403). Not claimed.
- The book by Kohavi, Tang and Xu: only its website was opened. Nothing in the lesson is taken from it.
- "Novelty", "leaks" and "long memory" as they apply to assistants: reasoning, no measurement opened. The 2017 paper covers novelty for websites.

## Browser list

1. Play: the settings show which button is pressed. "Run 100 tests" finishes without freezing the page, also with 8,000 users.
2. Seeds 1 to 100: nothing, 2,000, by user: 7 wrong; by conversation: 20 wrong. With the crash and 8,000: split off in all 100.
3. The range bar at 390 px: the zero line and both labels are visible, in both themes.
4. Flow: reads the last test; the last step says "do not read" when the split is off.
5. Experiment 1 takes about 1 second in terminal Python. Measure it in the browser: if it is over 15 seconds, lower 200.
