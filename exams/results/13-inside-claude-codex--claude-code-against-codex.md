# Exam result: Claude Code against Codex CLI

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only (with its catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 10).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Model and harness both change, and both experiments. |
| 2 | Right | 50,000 and 5,100; 50,000 and 6,000. The learner found "did not come from the cache" unclear. |
| 3 | Right | Changed test, own copy put back, report and do not fail. |
| 4 | Right | `5x` accepted, docstring refused, with the reason. |
| 5 | Right | 5 and 1, 0.22, no winner. |
| 6 | Right | False, then `proven` stays true after a `sed` change, and the folder comparison. The question's second trace was ambiguous. |
| 7 | Right | Permission defaults, both defaults, `permission_denials` and `declined`. |
| 8 | Right | Bare mode, settings files, empty `CODEX_HOME`, and the smaller product. |
| 9 | Right | 0.25, one vote per task, and what attempts do not give. |
| 10 | Right | Cannot be answered: neither product was run and the runs are made up. |
| 11 | Right | Time of day, and eight runs with each agent first twice. |
| 12 | Right | Full score, 80,000 and 2,600, the hidden test, no winner. The learner found "tokens written" unclear. |

## Misses

None.

## Changes

In the exam's questions (the rubric is unchanged):

- Question 2: "were not read from the cache".
- Question 6: the `sed` case is now a second trace.
- Question 12: asks for `read` and `written` as `read_usage` returns them.

The reworded questions have not been retaken.

In the lesson:

- Step 1 now says what `read`, `cached` and `written` mean.
- Run it yourself: the scoring command now returns to the script's folder first. As printed, it ran from inside a task folder and could not find the script.
- In real models: the "no flags" row now names the Claude Code version it needs (v2.1.302) and the settings condition.
- Two documentation pages added to the sources, and two rows to the claims sheet.

## Source check

Checked against public docs and the Codex source at the lesson's commit: the scripted-run defaults of both products, what bare mode skips and keeps, project instruction files, the sandbox defaults, the token fields, subagent and duplicate-message accounting, and the missing spending flag in `codex exec`. No other claim among these needed a change.

The page says that neither product was run and that the printed commands were not run, and it names no winner.
