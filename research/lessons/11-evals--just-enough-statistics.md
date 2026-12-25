# Claims sheet: 11-evals/just-enough-statistics

Checked 2026-12-26. Every quote was found in the page's or the PDF's own text on that day.

## Our data

- 200 grades: the check of `8-building/first-eval` on the recording in `code/_lib/json_runs.py` (SmolLM2-1.7B-Instruct, prompts A and B, 100 messages, 2026-12-25). `code/_lib/eval_stats.py` holds a copy. The lesson script recomputes it from the recording and asserts that it is the same.
- Everything else is a simulation with a true rate we chose, seed 0 unless said. The script asserts every simulated number in the lesson.
- The Play box uses another random generator (mulberry32), so its scores differ from the cells. Its start seed, 8, was picked so that the first five scores differ.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Questions as a sample | "drawn at random from a (hypothetical, infinite, unseen) super-population of questions" | Miller, arxiv.org/abs/2411.00640, 2024-11-01, section 2 |
| Error of a 1-or-0 score | equation 2, SE = √(s̄(1 − s̄)/n) | same, section 2.1 |
| Report format | "including the number of questions in each eval, and the standard error of each estimate in parentheses (fictional models and numbers)" | same, table 2 |
| 83.6% (3.2%) on 164; 65.5% (0.7%) on 5,000 | table 2, fictional | same |
| n − 1 for general scores | equation 1 | same |
| Clustered error | equation 4. Ours is the same sum written as squared family totals | same, section 2.2 |
| DROP 1.34 against 0.44, ratio 3.05 | "non-fictional numbers" | same, table 4 |
| Sample version | "Use this function when your data is a sample from a population." | docs.python.org/3/library/statistics.html, opened 2026-12-26 |
| Seeded `random()` is stable across versions | "will continue to produce the same sequence when the compatible seeder is given the same seed" | docs.python.org/3/library/random.html, opened 2026-12-26 |
| Company summary of the paper | "can be over three times as large as naive standard errors" | anthropic.com/research/statistical-approach-to-model-evals, 2024-11-19 |

## Ours, not sourced

- The table of what a standard error does not cover, the advice for alerts and dashboards, the bug table, the comparison with latency.
- The 2.9 points for 83.6% on 164 questions is our arithmetic. The paper prints 3.2 for its fictional model and does not explain it.

## Could not confirm

- A company's own page that shows a decision changed by an error bar. No wild card added.

## Browser list

- `<score-spread>` at 390 px and wide: slider, three sizes, Run one, Run 200, Clear. Bars at n = 400 are 1 point wide each.
- Flow `eval-scatter` at 390 px and wide, for n = 20, 100 and 400: the grid must not touch the axis. The two questions appear before their step.
- The formula renders with KaTeX. The code-like blocks in "Why p × (1 − p)" fit on a phone.
- The table of exact shares (5 columns) on a phone.
- Notes: text inside each SVG stays inside its box in the handwriting font.
