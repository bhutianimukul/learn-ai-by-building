# Exam result: Derivatives by nudging numbers

Date: 2026-12-26. Taker: zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 4 and 8).

| Q | Result | Note |
|---|---|---|
| 1 Measure one | right | |
| 2 Which way? | right | |
| 3 Two weights | right | (b) worked from the rule for `a ** 2`; the learner called it unclear |
| 4 Two steps | right | |
| 5 Smaller is better? | right | |
| 6 Train on what we care about | right | |
| 7 The bill | right | |
| 8 Scores of a language model | right | |
| 9 Three gradient checks | right | |
| 10 A gap at a corner | right | |
| 11 The trap | right | Gave no ratio, as the rubric asks. The learner called it unclear; no figure is sourced, so none was added |
| 12 One training step | right | |

## What was changed

- Lesson, step 4: added the formula for the second step's ratio, `2 * (prediction − 10)`, which gives −6 at 7.
- Lesson, gradient checker: said what `X` and `Y` in the code are.
- Exam and rubric: unchanged.

## Sources checked

CS231n (gradient checks), PyTorch 2.16 `gradcheck`, the micrograd README, Deep Learning section 4.3, the three video chapter titles and times, and the SmolLM2-135M weight count all match what the lesson says.
