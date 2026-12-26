# Claims sheet: 11-evals/regression-gates-in-ci

Written 2026-12-26. All pages opened that day and read in the page's own text.

## Where the numbers come from

- Real: the grades of prompts A and B on 100 messages, copied from `eval_stats.py`, which took them from a recording of SmolLM2-1.7B-Instruct. The script asserts that the copies are equal.
- Simulated: every false-alarm and miss rate. `imaginary_pr()` in `code/_lib/ci_gate.py`: 70 of 100 always pass, 20 pass on half of their runs, 10 always fail. 500 pull requests per number.
- Stand-in: the grades in Experiment 2 (80 of 100; 70 pass, 15 fail, 15 missing) and the scores in Experiment 1.
- Terminal: the gate's command line returned 0 (unclear), 1 (must-pass) and 2 (missing file). The pipe into `tee` returned 0 under `bash -e` and 1 under `bash --noprofile --norc -eo pipefail`.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Default shell | unspecified on Linux/macOS: `bash -e {0}`; `bash`: `bash --noprofile --norc -eo pipefail {0}` | docs.github.com, workflow syntax |
| pipefail | "When `shell: bash` is specified, `-o pipefail` is also applied to enforce early exit from pipelines that generate a non-zero exit status." | same |
| Exit code decides | "The runner will report the status of the step as fail/succeed based on this exit code." | same |
| Permissions | "If you specify the access for any of these permissions, all of those that are not specified are set to `none`." | same (extract) |
| Job timeout | "Default: 360" | same |
| Cancel | "specify `cancel-in-progress: true`" | same (extract) |
| Skipped by path filter | "Associated checks stay in a \"Pending\" state and block merging" | docs.github.com, troubleshooting required status checks |
| Job skipped by a conditional | "The job reports \"Success\"" | same |
| Required checks | "must have a `successful`, `skipped`, or `neutral` status before collaborators can make changes to a protected branch" | docs.github.com, about protected branches |
| Forks | "With the exception of `GITHUB_TOKEN`, secrets are not passed to the runner when a workflow is triggered from a forked repository." | docs.github.com, events |
| `pull_request_target` | "Running untrusted code on the `pull_request_target` trigger may lead to security vulnerabilities." | same (extract) |
| checkout 7 refuses fork code there | "checkout now refuses to check out fork pull request code by default when the workflow is triggered by `pull_request_target` or `workflow_run`" | github.com/actions/checkout README |
| Older checkout versions too | "backport `allow-unsafe-pr-checkout` to v6" and "to v4", releases of 2026-07-20 | github.com/actions/checkout releases |
| Code owner review | "Edit your branch protection rule and enable the option \"Require review from Code Owners\"" | docs.github.com, about code owners |
| Pin by SHA | "Pin actions to a full-length commit SHA" | docs.github.com, secure use |
| Versions | checkout v7.0.1, setup-python v7.1.0, upload-artifact v7.0.2 | `releases/latest` of each repository |
| Run evals on every change | "Set up continuous evaluation (CE) to run evals on every change" | developers.openai.com, evaluation best practices |

## Could not confirm

- **The workflow was not run.** No run exists. The file parses as YAML. The `git diff` and `git worktree` lines were not tested.
- Whether `upload-artifact` fails with "name already exists" when the same workflow run is re-run. If it does, a re-run turns red at "Keep the grades". The README offers an `overwrite` input.
- How a real hosted model's grades vary between runs. The 20 flaky examples are a setting.
- The wild cards were already in the repository. Their sources were not opened again.

## Browser list

- `<gate-bench>`: grid of 100 squares at 390 px (10 columns), click on a square, the three sliders by keyboard, both themes.
- The range line stays inside its box for 20 in 100 with 100 examples.
- The flow with: default, missing grades, must-pass, a clear drop. Both widths.
- The YAML block scrolls sideways inside its box on a phone.
- The formula in Go deeper renders.
