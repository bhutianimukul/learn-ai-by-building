# Exam result: Sandboxes and approvals compared

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, of 12. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Both questions, the sentence answers only the first, no wall. |
| 2 | Right | All eight outcomes. |
| 3 | Right | `.git` read-only, allow means outside the sandbox, Claude Code lets the commit through. |
| 4 | Right | Both meanings, the unsandboxed second run, strict mode. |
| 5 | Right | Called the examples unclear: the lesson had no sentence on outcomes under `never`. Lesson fixed. |
| 6 | Right | 1 and 5, and no wall under `bypassPermissions`. |
| 7 | Right | Called "without anybody meaning harm" and the Windows list unclear. Question and lesson fixed. |
| 8 | Right | All five with reasons. |
| 9 | Right | Reading, sending, two changes. Noted that no Codex setting for hiding a file is taught. Lesson now says it is not covered. |
| 10 | Right | No number invented. |
| 11 | Right | Folder, mode, commands, refusal, errors, what not to use. |
| 12 | Right | Gate, wall, second request and person in Codex; classifier and no wall in Claude Code. |

## What was changed

In the lesson:

1. After step 2: what happens under `never`, with three examples from the page's own table.
2. "Finding a dangerous command": Windows has its own list, left out here.
3. "Audit a setup": a Codex setting for hiding a file is not covered.
4. "Check it yourself", step 3: `codex sandbox macos ...` corrected to `codex sandbox -- ...`.

In the exam: question 7(a) no longer says "without anybody meaning harm". Rubric unchanged.

In the claims sheet: one row for the `codex sandbox` command.

## Claims checked against their sources on 2026-12-26

| Claim | Result |
|---|---|
| Claude Code starts in auto mode in a terminal and reads outside the working directories without a prompt | Holds |
| `claude -p` with no mode set starts in manual mode, and calls needing approval are denied | Holds |
| An unsandboxed second run can be approved with no prompt; strict mode turns it off | Holds |
| Some credential folders are hidden from boxed commands, `~/.npmrc` is not | Holds |
| Codex: `allow` runs outside the sandbox; a forced `rm` is forbidden under `never` | Holds |
| `codex sandbox macos <command>` | Did not hold in the source at the pinned commit, though the docs page still shows it. Fixed |

## Code cells

Read by eye, not run. Starters, solutions and checks agree with each other and with the numbers in the text.
