# Claims sheet: 11-evals/does-the-judge-agree

Checked 2026-12-26. Every quote was found in the page's own text on that day.

## Our data

- The recording and the labels are described in `11-evals--llm-as-judge.md`. DEV: 29 different replies, 19 fail. HELD: 19 different replies, 11 fail. One reader.
- Prompts and the rule "highest kappa on DEV" were not changed after the HELD verdicts were seen. The author had seen the HELD verdicts when Experiment 1 was written. The cut-off itself is computed from DEV only.
- Judges with round rates, the vendor and the "useful" judge are invented, and the page says so.
- The script asserts every number: 45%, 34%, 66%; kappa 0.08, 0.16, 0.49, −0.21; 83%, 5%, 34%; the ranges; the traffic table.
- `corrected_range` draws the two rates only. Seed 0, 2,000 rounds. Draws without power are dropped: this happens for Judge A and never for the three invented sizes.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Positive = an error | "Here, “positive” means an error is present" | hamel.dev/blog/posts/evals-faq/, 2026-09-18, modified 2026-11-28 |
| Two rates on held-out labels | "Focus on achieving high True Positive Rate (TPR) and True Negative Rate (TNR) with your judge on a held out labeled test set." | same |
| Number of labels | "Plan to label 100 to 200 examples for each failure mode"; "include 30 to 50 Pass examples and 30 to 50 Fail examples in both the dev and test sets" (when possible) | same |
| Disagreements | "Common issues include missing context or vague instructions." | same |
| Kappa between people | "using metrics like Cohen’s Kappa, which accounts for agreement beyond chance" | same |
| Kappa formula; 0.0 | "(p_o - p_e) / (1 - p_e)"; "0.0 indicates no agreement beyond what would be expected by chance" | scikit-learn, cohen_kappa_score, 1.10.0, opened 2026-12-26 |
| Correction formula, pass = 1, error text | "θ̂ = (p_obs + TNR - 1) / (TPR + TNR - 1)"; "1 = Pass, 0 = Fail"; "Judge must be better than random." | github.com/ai-evals-course/judgy, README and core.py, opened 2026-12-26 |
| Age of the formula | Title and year only: Rogan WJ, Gladen B, "Estimating prevalence from the results of a screening test.", Am J Epidemiol, 1978 | PubMed record 623091 |
| Name of the formula | "The Rogan-Gladen correction method for bias correction in diagnostic tests" | github.com/ai-evals-course/judgy, README, opened 2026-12-26 |
| ZenML case | first version 0/4 caught, 53/55 passed, 89.8% agreement; second 2/4, 27/55, 49.2%; third 3/4, 54/55, 96.6%. "Neither judge is ready to decide which replies people can skip." | zenml.io/evals/llm-judge-calibration, 2026-12-18 |

## Ours, not sourced

- The names "clear rate" and "power", the advice not to correct below a power of about 0.5, the table of errors by use, the production list.
- "One miss found in 5% of the passes stands for about 20" is arithmetic. ZenML's post makes the same point.

## Could not confirm

- The text of Rogan and Gladen 1978 (the publisher blocks automated reading). Only the catalogue record was read, and the lesson says so.
- The chapter on judges in the O'Reilly book named in the plan: not read. Nothing is taken from it.

## Browser list

- `<agree-bench>` at 390 px and wide: slider by mouse, touch and keyboard, the three presets, dots that overlap, the 2 by 2 table on a phone.
- The dots are drawn for the width at the time of drawing. Turn a phone and move the slider once.
- Flow `kappa-by-hand` for: as recorded, pass everything, fail everything, and −2.64. Labels "chance" and "agreement" must not touch the edge or each other.
- The KaTeX formula in step 2.
- d1-range: 2,000 rounds four times, plus the check, in Pyodide.
