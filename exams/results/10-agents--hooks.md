# Exam result: Hooks

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Trace it: right. Both hooks before the tool, no run, no hooks after, an error result with the reason.
2. Quiet for months: right.
3. Do the sum: right, 63.6% and independence.
4. Which side?: right, all four.
5. The edit that fails: right.
6. Exit code: right.
7. Round the corner: partly. One way round and two protections, but a limit for only one. The lesson named no limit for taking the right away.
8. For ever: right. The learner read "what happened" as a request for an incident the lesson does not tell.
9. The trap: right, gave no rate for a real model.
10. Two hooks, one request: right.
11. It read [hidden]: right.
12. Cumulative: right.

## Changed in the lesson

- "The hook guards a door, not a room" now names the price of taking a right away.
- Exit code 1: the sentence about the guard falling open now says that this holds unless `"onFailure": "block"` is set.
- The limit of Claude Code on a hook at the end now says that the eight continuations must have no tool call between them.
- Go deeper is shorter: three interview answers and three table rows that repeated earlier text are gone or cut down, and some sentences are tighter. No code cell was touched.

## Changed in the exam

- Question 8 asks what most likely happened. The rubric is unchanged.

## Outside claims checked against their sources

Every Claude Code hook event name, field, exit code and settings shape on the page was compared with the hooks reference, opened on 2026-12-26: `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `onFailure` and its version, exit codes 0, 1 and 2, the default time limit, the matcher, `command` with `args`, `${CLAUDE_PROJECT_DIR}`, `tool_input`, `file_path`, `stop_hook_active` and the cap of eight. The two points above were corrected; the rest held. The statements on the hooks guide, the skills page and the Codex hooks page that the lesson quotes held too.

The exercise with the real hook format was never run inside Claude Code. The lesson says so.
