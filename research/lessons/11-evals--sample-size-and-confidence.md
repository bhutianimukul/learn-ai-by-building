# Claims sheet: 11-evals/sample-size-and-confidence

Checked 2026-12-26. Every quote was found in the page's or the PDF's own text on that day.

## Our data

- `GRADES_A`, `GRADES_B`, `FAMILY`: see the claims sheet of `11-evals/just-enough-statistics`.
- Every number in Code along, Break it and Go deeper is computed by the lesson script and asserted there. Seed 0.
- The Play box is a port with another random generator. Wilson, plain and the 95% cut agree with Python on 408 inputs. Bootstrap ends differ by at most 2 examples on the 59 compared.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| The plain interval is unreliable | "the chaotic coverage properties of the Wald interval are far more persistent than is appreciated"; textbook rules "are misleading and defective in several respects and cannot be trusted" | Brown, Cai, DasGupta, Statistical Science 16(2), 2001. Abstract, read at repository.upenn.edu/handle/20.500.14332/47517 |
| What they recommend | "the Wilson interval or the equal-tailed Jeffreys prior interval for small n and the interval suggested in Agresti and Coull for larger n" | same |
| Wilson, 1927 | "introduced by Wilson (1927), recommended by Brown, Cai and DasGupta (2001) and Agresti and Coull (1998)" | NIST handbook, itl.nist.gov/div898/handbook/prc/section2/prc241.htm, opened 2026-12-26 |
| An advantage | "Another advantage is that the lower limit cannot be negative" | same |
| Bootstrap not needed for a mean | "we regard bootstrapping as unnecessary unless a complicated sampling scheme or estimator is being used" | Miller, arxiv.org/abs/2411.00640, 2024-11-01, section 2.1 |
| 969 questions for 3 points | n = (z0.025 + z0.20)² (1/9)/(0.03)² ≈ 969, paired, "Although these parameters are fictional, they are reasonable, and suggest that new evals should contain at least 1,000 questions in order to have good signaling ability" | same, section 5 |
| statsmodels default | `method = 'normal'`, "asymptotic normal approximation"; "wilson : Wilson Score interval" | statsmodels.org, proportion_confint, stable, opened 2026-12-26 |
| `choices` draws with replacement | "chosen from the population with replacement" | docs.python.org/3/library/random.html, opened 2026-12-26 |

## Ours, not sourced

- The table "Which method when", the bug table, the advice in "In production", the rule to gate on the lower end.
- 3 ÷ n for no failures is the usual rounding of 1 − 0.05^(1/n). The exact form is built in `8-building/prompt-attacks`.
- 1.28 for 90 of 100 tries, 0.84 for 80 of 100, 2.576 for 99%: standard normal values, checked with Python's `statistics.NormalDist`.

## Could not confirm

- The full text of Brown, Cai and DasGupta: only the abstract was read.
- That a comparison on the same examples needs fewer. The page says "often" and points to the next lesson. Miller's paper gives the reason (section 4.2).
- A company's own page with a decision changed by an interval. No wild card added.

## Browser list

- `<interval-lab>` at 390 px and wide: number fields, four presets, wrong values, slider, Draw 100 evals five times, Clear. 100 upright lines at 390 px are about 3 px apart.
- On a phone the method name and its range share one line in the top chart. "Rate ± 1.96 standard errors" with "100.0% to 100.0%" is the tightest pair at 280 to 300 px.
- Flow `try-every-truth` at 390 px and wide for 14 of 20, 20 of 20, 0 of 20 and 280 of 400. The question with two choices appears before step 3.
- The fraction formula in step 3 of Code along on a phone.
- Tables with long cells ("Which method when") on a phone.
- Notes: text inside each SVG stays inside its box in the handwriting font.
