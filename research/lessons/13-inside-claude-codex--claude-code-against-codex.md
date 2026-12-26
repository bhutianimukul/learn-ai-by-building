# Claims: 13-inside-claude-codex/claude-code-against-codex

All pages opened 2026-12-26. Codex source at commit `f8cc658d4616a071489aa0d2d67a04b57cb20412` (2026-12-25), read as raw files. `CX` stands for `https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/`. `CC` stands for `https://code.claude.com/docs/en/`. Neither product was run.

| Claim | Quote or code | Source |
|---|---|---|
| Codex: cached tokens are inside `input_tokens` | `non_cached_input` is `input_tokens - cached_input` | CX protocol/src/protocol.rs |
| Codex: event and usage fields, status `declined` | `turn.completed` with usage; `item.completed` | CX exec/src/exec_events.rs |
| Claude: total input is three fields | `cache_read_input_tokens + cache_creation_input_tokens + input_tokens` | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| Claude Code: bare mode | "skipping auto-discovery of your hooks, skills, custom commands, subagents, MCP servers, auto memory, and CLAUDE.md"; "In bare mode, Claude Code still reads settings files and their permission rules"; "In bare mode Claude has access to the Bash, file read, and file edit tools"; "bare mode doesn't use your subscription login" | CC headless |
| Claude Code: `usage` leaves out subagents | "the `usage` field undercounts as soon as nesting occurs" | CC agent-sdk/cost-tracking |
| Claude Code: messages share an id | "four assistant messages sharing the same ID and usage (count once)" | same |
| Claude Code: flags | `--max-budget-usd`, `--no-session-persistence`, `--permission-mode`, `--allowedTools` | CC cli-reference |
| Claude Code: refused calls | `permission_denials` on the result message | CC agent-sdk/typescript |
| Claude Code: project instructions | `AGENTS.md` is read when no `CLAUDE.md` or `CLAUDE.local.md` is in the working directory or above (v2.1.277 or later) | CC memory |
| Claude Code: scripted run with no mode set | "In Claude Code v2.1.302 or later, `claude -p` ... runs with no permission mode set start in Manual mode"; "Calls needing approval are denied" | CC permission-modes, headless |
| Claude Code: Bash sandbox is off until turned on | paraphrase | CC sandboxing |
| Codex: sandbox on, network off; `codex exec` is read-only by default | paraphrase | https://learn.chatgpt.com/docs/agent-approvals-security, https://learn.chatgpt.com/docs/non-interactive-mode |
| Codex: needs a Git repository; `CODEX_API_KEY`; `--ephemeral`, `--json` | paraphrase | https://learn.chatgpt.com/docs/non-interactive-mode |
| No agent source in Claude Code's public repository | top level at commit `12922d7e5f82e34763a16a680690f654dc9ac214`: README, CHANGELOG, plugins, examples, scripts and similar | https://github.com/anthropics/claude-code |

Our own numbers (48,000, 1,200 times, 0.25, 0.031, 0.146, 0.001, 123 and 124) come from `code/_lib/fair_race.py`. The six runs, their steps and their token counts are invented.

## Could not confirm

- That the printed commands work as written. They were not run.
- A spending limit for `codex exec`: not found in its options at this commit.
- That no agent source is anywhere in Claude Code's repository. Only the top level was looked at.
- Any public experiment that swaps one design choice between the two with the model fixed. None was found.
- That effort settings of the two are not comparable: inferred.

## Browser list

- `<fair-race>` at 390 px: two run cards in one column, long commands wrap, sliders by keyboard, both themes.
- The flow `score-one-run` for all three tasks, both widths. The first step shows raw JSON, cut to the width.
