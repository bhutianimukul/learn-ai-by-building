# Exam result: 11-evals/regression-gates-in-ci

Date: 2026-12-26. Zero-knowledge learner, lesson only.

Score: 11 right, 1 partly, 0 wrong. **Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Score | Note |
|---|---|---|
| 1 | right | |
| 2 | right | All four statuses and exit codes. |
| 3 | right | |
| 4 | right | The question said "one-word fix"; `shell: bash` is one line. |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | The question did not ask which kind of rule this is. |
| 9 | right | |
| 10 | right | |
| 11 | partly | (c): the lesson only said to count re-runs. |
| 12 | right | Open design. Required check, logged bypass and nightly run were left out. |

## Changed

- Lesson: says what to do when people re-run every day.
- Lesson: the `actions/checkout` refusal also reached older versions in July 2026, not only version 7.
- Lesson: code owners need the branch rule "Require review from Code Owners".
- Exam: "one-word fix" is now "one-line fix"; 8c asks which kind of rule it is. The rubric is unchanged.
- Claims sheet: two rows added, one open point replaced.

## Workflow check against GitHub's docs

Checked and confirmed: shell and `pipefail`, the step's exit code, `permissions`, `concurrency`, the default job timeout, the merge ref that `pull_request` checks out, `fetch-depth` and `persist-credentials`, skipped-by-filter against skipped-by-condition, secrets and forks, and the three action versions and their `v7` tags. The workflow was still not run.

Not settled: whether "Keep the grades" fails with a name conflict when the same run is re-run.
