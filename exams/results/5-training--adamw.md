# Exam result: 5-training/adamw

2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong. Pass** (pass mark 10 of 12, none wrong on 1, 4 and 6).

| # | Question | Result |
|---|---|---|
| 1 | Trace | right |
| 2 | Two weights | right |
| 3 | Agreement | right |
| 4 | The W | right |
| 5 | No correction | right |
| 6 | The resume | right |
| 7 | It hovers | right |
| 8 | The rare token | right |
| 9 | Memory | right |
| 10 | Turned valley | right |
| 11 | Settings | right |
| 12 | The trap | right (said the lesson does not have it) |

## Changed

- Summary line: "the optimiser behind most language models" had no source; now "an optimiser used to train language models".
- Experiment 1: added the step-2 ratio, 4.25, which the cell prints.
- Common bugs: the zero-slope test now asks for a fresh optimiser (old averages would still move the weights). Exam rubric 4 says the same.
- Common bugs: "a frozen weight keeps shrinking" now says frozen by setting its slope to 0. PyTorch skips a weight that has no slope at all.

## Outside claims checked

Confirmed in the sources: the Adam paper's step bound, sparse-gradient wording and bias correction (section 2.1 and nearby, beyond the abstract); the decay in Algorithm 2 of the AdamW paper, its 15% result and its stated limit; PyTorch's AdamW defaults and the `Adam` switch; nanoGPT's settings and decay groups; GPT-3's appendix B settings.

The PyTorch bug-table rows are still not run.
