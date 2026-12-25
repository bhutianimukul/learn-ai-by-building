# Claims sheet: 11-evals/comparing-two-versions

Checked 2026-12-26. The quotes from Miller were found in the text of the PDF on that day.

## Our data

- Prompts A and B: the check of `8-building/first-eval` on the recording in `code/_lib/json_runs.py` (SmolLM2-1.7B-Instruct, 100 messages, 2026-12-25, one answer per message). Three searches on 30 questions: `9-rag/hybrid-search`. `code/_lib/paired.py` holds copies. The lesson's script recomputes both and asserts that they are the same, and asserts every number that the lesson prints.
- The margin of 5 points was chosen by us for the exercise, after the grades were known. The lesson tells readers to choose it before.
- The box uses another random generator. The seed of its paired range (26) was picked so that the first range shown is the one on the page. Its unpaired range is −5 to +20 where the cell prints −4 to +19.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Pairing narrows the error | "Because eval question scores are likely to be positively correlated, even across unrelated models, paired differences represent a “free” reduction in estimator variance when comparing two models." | Miller, arxiv.org/abs/2411.00640, 2024-11-01, section 4.2 |
| What to publish | "include pairwise differences, pairwise standard errors, and score correlations whenever two or more models are being evaluated" | same |
| Relation with the correlation | SE paired = √(SE_A² + SE_B² − 2 SE_A SE_B Corr) | same |
| Made-up example: one gain real, two losses noise | "the differences on HumanEval and MGSM are indistinguishable from statistical noise". The lesson quotes the last five words with "are" | same, and table 5 ("fictional data") |
| Clustered paired error | equation 8 | same |
| `binomtest(k, n, p=0.5, alternative='two-sided')` | signature | docs.scipy.org, page for 1.18.0, opened 2026-12-26 |
| `permutation_test`, default `'independent'`; `'samples'` for paired | "'samples' : observations are assigned to different samples but remain paired with the same observations from other samples" | docs.scipy.org, opened 2026-12-26 |
| `mcnemar(table, exact=True, correction=True)` | signature; exact uses the binomial distribution | statsmodels.org, page for 0.15.0, opened 2026-12-26 |

## Ours, not sourced

- The table of misreadings of p, the bug table, the production advice, the A-against-A test, the comparison with a diff of test runs.
- "Up to 26 in 100" for six tests and "46 in 100" for twelve: 1 − 0.95^n, for independent tests at exactly 5%. The sign test is a little stricter than 5%, and our six tests share questions.

## Could not confirm

- The library calls were read, not run.
- A company's own page that tells of a decision changed by a paired comparison. No wild card added.

## Browser list

- `<paired-lab>` at 390 px and wide: 10 squares per row, arrow keys and Enter, Dim, Break the pairs, Reset, and the three sets. The facts row wraps.
- Dark and light theme: green ▲ and red ▼ on the squares, and the dimmed squares.
- Flow `coin-split` for all three sets, after an edit, after Break the pairs, and with no disagreement left (it shows a plain message).
- The formula with subscripts renders with KaTeX. The table of misreadings fits a phone.
- `flip_signs` with 4 × 5,000 worlds in Pyodide: how long does it take?
- Text inside each hand note stays in its box in the handwriting font.
