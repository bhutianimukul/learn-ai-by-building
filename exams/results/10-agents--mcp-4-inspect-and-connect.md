# Exam result: MCP 4: Inspector, Claude Code and Codex

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 1, 3 and 9).

1. Works for me: right.
2. Name the step: right.
3. Write both entries: right.
4. A silent typing mistake: right.
5. The repair that does nothing: right.
6. Dead or alive: right.
7. The build is green: right.
8. Text or number: right.
9. The trap (start times): right. It gave no times as measured, named the 30 and 10 seconds as limits and said that the lesson ran a toy. The missing milliseconds are the point of the question.
10. Which change stops the build: right.
11. Strangers' code: right.
12. Cumulative trace: partly right. It put the model after the call and said that the model step is never reached. In a real question the model picks the tool before `tools/call` is sent. The lesson showed the ladder without saying that it is the order of testing.

## Changed

- "The idea": added that the ladder is the order in which you test, and that in a real question the model picks first (question 12).
- "In real models": added where to set `tool_timeout_sec` in Codex and in which unit (the learner found no value to set).
- Step 2 introduction: says that the toy's rule about passing variables is ours, and that Claude Code's MCP page does not say which variables it passes by itself.
- Step 1 introduction: it said that each kind of failure has its own number, above a table where two share one.

## Outside claims checked against the official pages of 2026-12-26

- Inspector: the two launch commands, the CI recipe, exit codes 1, 3, 4, 5 and 14, the typing of `--tool-arg`, `legacy` as the default and `--protocol-era`.
- Claude Code: `claude mcp add`, `get`, `list`, `remove --scope`, scopes not merged, unset `${VAR}`, time limits, and `claude -p` with `.mcp.json`.
- Codex: `codex mcp add` and `list`, `/mcp`, the configuration files, `env_vars`, and the defaults of 10 and 60 seconds.

All of these held. The commands were not run.
