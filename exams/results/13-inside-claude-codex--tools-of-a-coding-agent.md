# Exam result: The tools of a coding agent

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the three catch-up cards).

Score: 10 right, 2 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 3 and 7).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | partly | Saw the missing plus, but said the call is simply deleted and did not say that the kept line is searched for. The question did not give the file, and its context line had one space too few. The lesson did not say what is searched for. Both fixed. Called unclear: the spacing, and a patch with no `+` line. |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | Called unclear: `Edit` with context on both sides seemed not measured. It was: the 130 characters have two lines in both texts. The table label named only the old text. Fixed. |
| 10 | right | Called "not measured", which is the expected answer. |
| 11 | right | |
| 12 | partly | Started the search at the heading line, not on the line after it. The lesson did not say which. Added. The rest was right. |

## Changed

- Lesson: what the patch searches for, where it starts after a heading, and that a change with no `+` line only removes.
- Lesson: corrected the table label for the 130 characters.
- Lesson: said that the patch port was not compared with the Rust program, and that the JavaScript example was not run.
- Lesson: `exec` hands back pictures and sound too, not only what goes through `text()`.
- Exam: question 4 now gives the file's content, and its context line has the right spacing. Rubric unchanged.
- Claims sheet: the helpers of `exec`.

The lesson already says that the commands under "Look at your own" were not run.

## Outside claims checked against their sources

- Codex's search: four looks, first fit, the start after a heading, kept lines keeping the file's text.
- Codex works out all files before it writes, then writes file by file.
- `code_mode_only` for every model in the built-in list except `gpt-5.5`, and the description of `exec`.
- `update_plan` off unless configured, the 10 second default of `exec_command`, and no tool for reading a text file among the core tools.
- Claude Code: `Edit` rules, `Glob` and `Grep` absent by default, 58 tool names, to-do tools, Code Mode experimental and off by default, and the two error texts of the API text editor tool.

All held, apart from the `exec` wording above.

## Not run

The lesson's script, its browser cells and widgets, the Rust program, Claude Code and Codex.
