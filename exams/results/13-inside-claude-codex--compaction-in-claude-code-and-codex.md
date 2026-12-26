# Exam result: Compaction in Claude Code and Codex

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 10).

1. Partly. Named both ways in, but not the empty-summary test. The question was unclear about "separates".
2. Right.
3. Right.
4. Right.
5. Right. Named the assumption about the last skill.
6. Right.
7. Partly. The lesson did not say plainly how a sub-folder `CLAUDE.md` loads before compaction.
8. Right.
9. Right.
10. Right. Gave no measured number.
11. Right. Its better test relied on emptying a real summary, which the lesson's steps do not do. The lesson was unclear.
12. Right.

## Changed

- Lesson: added when a sub-folder `CLAUDE.md` loads and why compaction can drop it.
- Lesson: the empty summary is now said to be in the page's model only. The checklist says how to make a real summary's job harder and how to read the codewords.
- Lesson: the compaction on a model change also needs the session to be too big for the new model.
- Exam: question 1 now asks which test tells the two ways apart. The rubric is unchanged.
- Claims sheet: two rows added for the sub-folder load and the model change.

## Checked against the sources

Claude Code's documentation and the Codex source at the pinned commit: what survives compaction (root and sub-folder files, changed file paths, skill caps), the thresholds and idle compaction, the two Codex budgets and which provider takes which path, the 90% limit and the model change, the overflow retry and the cut in the middle. All held except the missing condition on the model change.

The code cells were read, not run. No error was found in the starters, solutions or checks.
