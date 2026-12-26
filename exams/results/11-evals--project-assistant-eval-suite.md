# Exam result: 11-evals/project-assistant-eval-suite

Date: 2026-12-26. Zero-knowledge learner, lesson only.

Score: 10 right, 2 partly, 0 wrong. **Pass** (mark: 10 of 12, none wrong on 1, 5 and 9).

| Q | Score | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | partly | The lesson did not state that the other four failures are 3 wrong facts and 1 search miss. |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | "Not taught" is the correct answer: the lesson records no large model as a judge. |
| 10 | right | |
| 11 | partly | The lesson did not state the slice of a19 or its failure name under `rule`. |
| 12 | right | Open design. |

## Changed

- Lesson: states the split of the other four failures of `live`.
- Lesson: follows a19 through the three versions, with its slice and failure name.
- Lesson: narrowed the claim about model judges used as filters. It holds as far as the judge gives the same verdict twice.
- Exam and rubric: unchanged.

## Checked

- The page says that the judge is a word rule and not a model, and that the gate commands were not run inside GitHub Actions.
- The page says that no person graded the replies. No statement that a person labelled them was found in the lesson or its widget.
- Outside claims: the Anthropic quote on 20-50 tasks and its date, and the Husain and Shankar quote on 100 traces and both dates, were confirmed at the sources.
- The lesson's code was not run for this check.
