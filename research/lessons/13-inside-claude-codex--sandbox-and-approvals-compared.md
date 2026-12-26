# Claims: 13-inside-claude-codex/sandbox-and-approvals-compared

All pages opened 2026-12-26. Codex source at commit `f8cc658d4616a071489aa0d2d67a04b57cb20412` (2026-12-25T01:37:59Z). `CX` stands for `https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/`. Neither product was run.

| Claim | Quote or code | Source |
|---|---|---|
| Claude Code starts in auto mode in a terminal | "With Claude Code v2.1.283 or later, auto mode is the built-in starting permission mode for interactive terminal and VS Code sessions." | https://code.claude.com/docs/en/permission-modes |
| Auto mode: reads and edits in the project run, the rest goes to a classifier | "Everything else goes to the classifier" | same |
| Auto mode reads outside the project | "In auto mode, Claude reads files outside your working directories without a prompt by default" | same |
| No guarantee | "Auto mode reduces permission prompts but does not guarantee safety." | same |
| Back to asking after 3 in a row or 20 in all | "if the classifier blocks an action 3 times in a row or 20 times total, auto mode pauses and Claude Code resumes prompting" | same |
| `claude -p` starts in manual mode | "Calls needing approval are denied unless you approve them with an allow rule, hook, …" (v2.1.302 or later) | same |
| Manual mode: a read-only command outside the project | "most of these commands prompt" | https://code.claude.com/docs/en/permissions |
| A rule for `curl` does not cover `/usr/bin/curl` | text of the page | same |
| Sandbox is off by default, for commands only, and no boundary | "Sandboxing is off until you turn it on"; "Bash sandboxing isn't a security boundary." | https://code.claude.com/docs/en/sandboxing |
| Auto-allow | "Claude Code approves most sandboxed Bash commands for you"; not in auto mode from v2.1.345 | https://code.claude.com/docs/en/sandbox-setup |
| Second run outside | "A matching allow rule, auto mode's classifier, or `bypassPermissions` mode can approve the request with no prompt." | same |
| The self-check | "touch ~/sandbox-probe", "curl --noproxy '*' https://example.com", the three error texts | same |
| `.git/hooks` and `.git/config` can fail in the box, the rest of `.git` is writable | "A sandboxed command can write to parts of your repository's `.git` folder." | https://code.claude.com/docs/en/sandbox-reference |
| `~/.npmrc` is readable in the box, some folders are hidden | "including credential files such as `~/.npmrc`"; hidden by default from v2.1.341 | same |
| Codex: defaults | "Version-controlled folders: `Auto` (workspace write + on-request approvals)"; "By default, the agent runs with network access turned off." | https://learn.chatgpt.com/docs/agent-approvals-security |
| Codex: two layers | "What Codex can do technically" | same |
| Codex: `codex sandbox` takes no platform word at this commit (`HostSandboxArgs` is chosen by OS; the first positional is the program). The docs page still shows `codex sandbox macos` | `type HostSandboxArgs = codex_cli::SeatbeltCommand;`, test `sandbox_runs_launcher_executable` | CX cli/src/main.rs |
| Codex: a commit | "This is why commands like `git commit` may still require approval to run outside the sandbox" | https://learn.chatgpt.com/docs/config-file/config-advanced |
| Codex: `allow` | "Run the command outside the sandbox without prompting." | https://learn.chatgpt.com/docs/agent-configuration/rules |
| Codex: `codex exec` | "By default, `codex exec` runs in a read-only sandbox." | https://learn.chatgpt.com/docs/non-interactive-mode |
| Codex: an unmatched command | dangerous: never is `Forbidden`, else `Prompt`. Otherwise `Allow`, "relying on the sandbox for protection" | CX core/src/exec_policy.rs |
| Codex: forced rm, `sudo`, `env`, scripts | `rm_args_include_force_option`, `dangerous_command_match_for_exec` | CX shell-command/src/command_safety/is_dangerous_command.rs |
| Codex: edits | inside writable paths: `AutoApprove`; else `Reject` with never, `AskUser` with on-request | CX core/src/safety.rs |
| Codex: no automatic second run | orchestrator returns the denial to the model; the prompt tells it to ask with `require_escalated` | CX core/src/tools/orchestrator.rs, prompts/templates/permissions/approval_policy/on_request.md |
| Codex: workspace mode reads the whole disk | `has_full_disk_read_access` | CX protocol/src/protocol.rs |
| Codex: reviewer stops the turn | 3 in a row, or "10 denials in the last 50 reviews in that turn" | https://learn.chatgpt.com/docs/sandboxing/auto-review |

Our own numbers (3/7, 1/9, 5/4/1, 4/3/3, 4/3/3 with never, 1/9 with nobody, four against one unseen) come from `code/_lib/two_gates.py`.

## Could not confirm

- Anything by trying. PLAN asks for "verified by trying"; neither product was run. The page says so three times.
- What the classifier decides on the seven actions.
- Whether a company's managed settings change these defaults for a reader.
- That the ten actions behave exactly as modelled: `npm test` is assumed to write only in the project and to use no network.

## Browser list

- `<two-gates>` at 390 px: four groups of buttons, ten lines with two results under each name.
- The flow at both widths, for `touch`, an edit, `rm -rf build` and `git commit`: text in the boxes, the action box between gate and wall.
- The hand notes and the summary note: text inside the picture.
- Both themes, keyboard on the radio buttons, reduced motion.
