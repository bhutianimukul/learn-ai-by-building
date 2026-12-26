# Claims sheet: 10-agents/hooks

All pages opened 2026-12-26. Quotes marked (raw) were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Before and after | PreToolUse "Before a tool call executes. Can block it" · PostToolUse "After a tool call succeeds" (raw) | https://code.claude.com/docs/en/hooks |
| Exit codes | "Exit code 1 without valid JSON output is a non-blocking error unless the hook is one whose failure blocks the action. To enforce a policy, use `exit 2`." (raw) | same page |
| Fails open by default, and the setting | "On most events, when a hook fails or times out, Claude Code still carries out the action. A policy hook with a wrong path or a crashing script then lets everything through. To block the action instead, set `"onFailure": "block"` on a `command`, `http`, or `mcp_tool` hook. Requires Claude Code v2.1.295 or later." (raw) | same page |
| Form of the settings, `args` | "A command hook runs as exec form when `args` is set" · `${CLAUDE_PROJECT_DIR}` as a placeholder (raw) | same page |
| Changed input meets the rules | "Claude Code evaluates permission rules against the input your hook returns." (raw) | same page |
| Changed output | "`updatedToolOutput` only changes what Claude sees. The tool has already run by the time the hook fires" · telemetry "also captures the original" output (raw) | same page |
| Limit of the Stop hook | "Claude Code applies an 8-consecutive-continuation cap" · `stop_hook_active` "is `true` when Claude Code is already continuing as a result of a stop hook" (raw) | same page |
| Rights | "Command hooks execute shell commands with your full user permissions." (raw) | same page |
| Several hooks; rewrites | "most restrictive decision applies" · "Claude Code doesn't merge the rewrites or guarantee which rewrite the tool runs with" | https://code.claude.com/docs/en/hooks-guide |
| After cannot undo | "`PostToolUse` hooks can't undo actions since the tool has already executed." | same page |
| Rule that must hold: hook | "Claude skipped a rule that must hold every time: move the rule into a hook" | https://code.claude.com/docs/en/skills |
| Codex: place, exit code, time limit | `.codex/hooks.json` · "You can also use exit code `2` and write the blocking reason to `stderr`." · "Defaults to `600`." (raw) | https://learn.chatgpt.com/docs/hooks |
| Codex: limits | "Treat tool hooks as a useful guardrail, not a complete enforcement boundary." · "Hosted tools, such as `WebSearch`": No, No (raw) | same page |
| Codex: failure | "A `PreToolUse` error, timeout, or malformed response can let the tool run." This sentence stands in the section on managed hooks. (raw) | same page |
| Codex: parallel, trust | "launched concurrently, so one hook can't prevent another matching hook from starting" · "Non-managed hooks must be reviewed and trusted before they run", recorded against the hook's hash (raw) | same page |
| 63%, 9.5%, all counts of the session | our run of `code/10-agents/hooks.py` | our own run |

## Could not confirm

- How often a real model breaks a rule that stands only in the prompt. No model was run. The 99% is called an assumption on the page.
- The exercise with the real format follows the documentation. It was not run inside Claude Code or Codex.
- Whether subagents pass the same hooks in each product. The lesson speaks only of a loop you wrote yourself.

## Browser list

1. `<hook-bench>` fetches `code/_lib/hooks.py`. Check that it loads and that the flow draws after it.
2. At 390 px: the rows of the session stack, and the path field stays inside the box.
3. Press a request with the keyboard: the focus stays on it after the list is drawn again.
4. In the flow, the question "will this tool run?" comes before the words of the hooks are visible.
5. Switch protect to "has a bug" and the crash setting to both values: the red and green facts at the bottom change.
6. Dark theme: colours of "not run" and of the flow's stopped box.
