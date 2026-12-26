# Exam result: How the context is assembled

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 8).

1. Which files: right.
2. The budget: right.
3. Two agents: right.
4. A rule that must hold: right.
5. It works for everybody else: right.
6. Two test commands: right. The question did not name the payments file or the agent.
7. Edited too late: right.
8. Did it arrive: right.
9. Foreign code: right.
10. Empty file: right.
11. The trap: partly right. It gave no percentage and said why, but left out that the prompt has the same role as the project rules and comes after them.
12. All together: right.

**Changed**

- Lesson: says which payments file has 71 bytes.
- Lesson: says that a rule and the prompt share the role `user`, that the prompt comes later, and that nothing measures which one wins.
- Lesson: the delayed effect of a `CLAUDE.md` edit is now stated for the project's root file and the home file only, as the docs do.
- Exam, question 6: names `AGENTS.override.md` and Codex. The rubric is unchanged.

**Sources checked again**

Codex source at the named commit (empty override in a project folder and at home, untrusted project, replacement notice, the 32 KiB cut and its warnings, the opening of the request), the `codex debug prompt-input` entry in the command docs, and the Claude Code docs on memory and caching. No claim failed apart from the wording about `CLAUDE.md` edits above. Neither program was run.
