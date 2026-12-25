# Exam result: Permissions

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 3 and 9).

1. Four paths: right. `startswith` allows all four, only the first should pass; `realpath` on both sides and `commonpath`.
2. Half resolved: right.
3. The careless line: right, including the swapped order.
4. An exception: right, but the learner had to piece the second way out together from nearby advice.
5. Read the line: right, all five.
6. Helpful cleaning: right. It did not add that the whole line should then be refused or put to a person; the question did not ask for the fix.
7. The missing test: right.
8. Two allows: right.
9. The trap: right, gave no share. It did not mention that the eight requests are a stand-in written by the authors.
10. Checked, then opened: right.
11. Whose rules?: right.
12. Cumulative trace: right. The learner noted that the lesson text listed five of the seven rules.

## Changed in the lesson

- The rule table now lists all seven rules that the code and the Play bench use (`README.md` and `git diff` were missing).
- After step 1, two ways to get an exception inside a folder are now stated.

The exam is unchanged.

## Outside claims checked against their sources

All five held: Claude Code's rule order and its stated limit for Bash rules; its handling of links and the second check at the open; OpenCode's last match, default and compound rule; Codex's strictest match and line splitting; the prefix-matching security advisory (versions, date, severity).
